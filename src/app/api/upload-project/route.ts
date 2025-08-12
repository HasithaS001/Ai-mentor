import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as JSZip from 'jszip';
import { simpleGit } from 'simple-git';
import { model } from '@/lib/gemini';

// Store projects in memory for demo purposes
// In production, use a database
const projects = new Map<string, {
  id: string;
  name: string;
  description: string;
  techStack: string[];
  dependencies: string[];
  files: { path: string; content: string }[];
}>();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const projectId = uuidv4();
    const tempDir = path.join(os.tmpdir(), `project-${projectId}`);
    
    // Create temp directory
    fs.mkdirSync(tempDir, { recursive: true });
    
    // Handle ZIP file upload
    const zipFile = formData.get('zipFile') as File;
    const repoUrl = formData.get('repoUrl') as string;
    
    let projectFiles: { path: string; content: string }[] = [];
    
    if (zipFile) {
      // Process ZIP file
      const buffer = Buffer.from(await zipFile.arrayBuffer());
      const zip = await JSZip.loadAsync(buffer);
      
      // Extract files
      const extractPromises: Promise<void>[] = [];
      
      zip.forEach((relativePath, file) => {
        if (!file.dir) {
          const extractPath = path.join(tempDir, relativePath);
          const extractDir = path.dirname(extractPath);
          
          extractPromises.push(
            file.async('nodebuffer').then(content => {
              fs.mkdirSync(extractDir, { recursive: true });
              fs.writeFileSync(extractPath, content);
              
              // Add to project files (limit to text files)
              const ext = path.extname(relativePath).toLowerCase();
              const textExtensions = ['.js', '.ts', '.jsx', '.tsx', '.html', '.css', '.json', '.md', '.py', '.java', '.c', '.cpp', '.h', '.php', '.rb'];
              
              if (textExtensions.includes(ext)) {
                projectFiles.push({
                  path: relativePath,
                  content: content.toString('utf-8')
                });
              }
            })
          );
        }
      });
      
      await Promise.all(extractPromises);
    } else if (repoUrl) {
      // Clone Git repository
      const git = simpleGit();
      await git.clone(repoUrl, tempDir);
      
      // Read files recursively
      projectFiles = readFilesRecursively(tempDir);
    } else {
      return NextResponse.json({ error: 'No project file or repository URL provided' }, { status: 400 });
    }
    
    // Generate project summary using Gemini
    const projectSummary = await generateProjectSummary(projectFiles);
    
    // Store project data
    projects.set(projectId, {
      id: projectId,
      name: projectSummary.name || 'Unnamed Project',
      description: projectSummary.description || 'No description available',
      techStack: projectSummary.techStack || [],
      dependencies: projectSummary.dependencies || [],
      files: projectFiles
    });
    
    // Clean up temp directory
    fs.rmSync(tempDir, { recursive: true, force: true });
    
    return NextResponse.json({
      projectId,
      summary: projectSummary
    });
  } catch (error) {
    console.error('Error processing project upload:', error);
    return NextResponse.json({ error: 'Failed to process project upload' }, { status: 500 });
  }
}

// Helper function to read files recursively
function readFilesRecursively(dir: string, baseDir: string = dir): { path: string; content: string }[] {
  const files: { path: string; content: string }[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      // Skip node_modules and .git directories
      if (entry.name !== 'node_modules' && entry.name !== '.git') {
        files.push(...readFilesRecursively(fullPath, baseDir));
      }
    } else {
      // Only include text files
      const ext = path.extname(entry.name).toLowerCase();
      const textExtensions = ['.js', '.ts', '.jsx', '.tsx', '.html', '.css', '.json', '.md', '.py', '.java', '.c', '.cpp', '.h', '.php', '.rb'];
      
      if (textExtensions.includes(ext)) {
        try {
          const relativePath = path.relative(baseDir, fullPath);
          const content = fs.readFileSync(fullPath, 'utf-8');
          files.push({ path: relativePath, content });
        } catch (error) {
          console.error(`Error reading file ${fullPath}:`, error);
        }
      }
    }
  }
  
  return files;
}

// Generate project summary using Gemini
async function generateProjectSummary(files: { path: string; content: string }[]): Promise<{
  name: string;
  description: string;
  techStack: string[];
  dependencies: string[];
}> {
  try {
    // Prepare input for Gemini
    const fileList = files.map(f => f.path).join('\n');
    const packageJsonFile = files.find(f => f.path.endsWith('package.json'));
    const readmeFile = files.find(f => f.path.toLowerCase().includes('readme.md'));
    
    let packageJson = '';
    if (packageJsonFile) {
      packageJson = packageJsonFile.content;
    }
    
    let readme = '';
    if (readmeFile) {
      readme = readmeFile.content;
    }
    
    const prompt = `
      Analyze this project and provide a summary in JSON format.
      
      File list:
      ${fileList}
      
      Package.json (if available):
      ${packageJson}
      
      README (if available):
      ${readme}
      
      Please provide the following information in JSON format:
      {
        "name": "Project name",
        "description": "Brief project description (1-2 sentences)",
        "techStack": ["List", "of", "technologies", "used"],
        "dependencies": ["List", "of", "key", "dependencies"]
      }
    `;
    
    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    // Extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (error) {
        console.error('Error parsing JSON from Gemini response:', error);
      }
    }
    
    // Fallback
    return {
      name: 'Unnamed Project',
      description: 'No description available',
      techStack: [],
      dependencies: []
    };
  } catch (error) {
    console.error('Error generating project summary:', error);
    return {
      name: 'Unnamed Project',
      description: 'No description available',
      techStack: [],
      dependencies: []
    };
  }
}

// Get project by ID
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const projectId = url.searchParams.get('id');
  
  if (!projectId) {
    return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
  }
  
  const project = projects.get(projectId);
  
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }
  
  return NextResponse.json(project);
}
