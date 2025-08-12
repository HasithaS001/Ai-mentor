import React, { useState } from 'react';
import { FolderIcon, DocumentIcon, ChevronRightIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

interface FileExplorerProps {
  files: { path: string; content: string }[];
  onFileSelect: (filePath: string) => void;
  selectedFile: string;
}

interface FileTreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children: FileTreeNode[];
  content?: string;
}

export default function FileExplorer({ files, onFileSelect, selectedFile }: FileExplorerProps) {
  // Build file tree structure
  const buildFileTree = (files: { path: string; content: string }[]): FileTreeNode => {
    const root: FileTreeNode = {
      name: 'root',
      path: '',
      isDirectory: true,
      children: [],
    };

    files.forEach(file => {
      const pathParts = file.path.split('/');
      let currentNode = root;

      pathParts.forEach((part, index) => {
        const isLastPart = index === pathParts.length - 1;
        const path = pathParts.slice(0, index + 1).join('/');
        
        // Check if the node already exists
        let node = currentNode.children.find(child => child.name === part);
        
        if (!node) {
          // Create new node
          node = {
            name: part,
            path: path,
            isDirectory: !isLastPart,
            children: [],
            content: isLastPart ? file.content : undefined,
          };
          currentNode.children.push(node);
        }
        
        currentNode = node;
      });
    });

    // Sort directories first, then files alphabetically
    const sortNodes = (nodes: FileTreeNode[]): FileTreeNode[] => {
      return nodes.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
    };

    // Sort all levels of the tree
    const sortTree = (node: FileTreeNode): FileTreeNode => {
      if (node.children.length > 0) {
        node.children = sortNodes(node.children);
        node.children.forEach(child => sortTree(child));
      }
      return node;
    };

    return sortTree(root);
  };

  const fileTree = buildFileTree(files);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root']));

  const toggleFolder = (path: string) => {
    const newExpandedFolders = new Set(expandedFolders);
    if (newExpandedFolders.has(path)) {
      newExpandedFolders.delete(path);
    } else {
      newExpandedFolders.add(path);
    }
    setExpandedFolders(newExpandedFolders);
  };

  const renderFileTree = (node: FileTreeNode, level = 0): JSX.Element => {
    const isExpanded = expandedFolders.has(node.path || 'root');
    const isSelected = node.path === selectedFile;
    
    if (node.name === 'root') {
      return (
        <div key="root">
          {node.children.map(child => renderFileTree(child, level))}
        </div>
      );
    }

    return (
      <div key={node.path} className="select-none">
        <div 
          className={`flex items-center py-1 px-2 rounded-md ${
            isSelected ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300' : 
            'hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
          style={{ paddingLeft: `${(level * 12) + 8}px` }}
          onClick={() => {
            if (node.isDirectory) {
              toggleFolder(node.path);
            } else {
              onFileSelect(node.path);
            }
          }}
        >
          {node.isDirectory ? (
            <>
              <span className="mr-1 w-4">
                {isExpanded ? (
                  <ChevronDownIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                ) : (
                  <ChevronRightIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                )}
              </span>
              <FolderIcon className="h-4 w-4 text-yellow-500 mr-2" />
            </>
          ) : (
            <>
              <span className="mr-1 w-4"></span>
              <DocumentIcon className="h-4 w-4 text-gray-500 dark:text-gray-400 mr-2" />
            </>
          )}
          <span className="truncate text-sm">{node.name}</span>
        </div>
        
        {node.isDirectory && isExpanded && (
          <div>
            {node.children.map(child => renderFileTree(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full overflow-auto bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700">
      <div className="p-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Project Files</h3>
        <div className="file-tree">
          {renderFileTree(fileTree)}
        </div>
      </div>
    </div>
  );
}
