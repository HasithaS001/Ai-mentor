import React from 'react';
import { ChipIcon, CodeBracketIcon, CubeIcon } from '@heroicons/react/24/outline';

interface ProjectSummaryProps {
  projectId: string;
  summary: {
    name: string;
    description: string;
    techStack: string[];
    dependencies: string[];
  };
  onStartLearning: () => void;
}

export default function ProjectSummary({ projectId, summary, onStartLearning }: ProjectSummaryProps) {
  return (
    <div className="max-w-4xl mx-auto p-6 animate-fadeIn">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6">
          <h2 className="text-2xl font-bold text-white">{summary.name}</h2>
          <p className="mt-2 text-indigo-100">{summary.description}</p>
          <div className="mt-4">
            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">
              Project ID: {projectId}
            </span>
          </div>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="flex items-center text-lg font-medium text-gray-900 dark:text-white">
                <CodeBracketIcon className="h-5 w-5 mr-2 text-indigo-500" />
                Tech Stack
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {summary.techStack.length > 0 ? (
                  summary.techStack.map((tech, index) => (
                    <span 
                      key={index}
                      className="inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200"
                    >
                      {tech}
                    </span>
                  ))
                ) : (
                  <p className="text-gray-500 dark:text-gray-400">No tech stack detected</p>
                )}
              </div>
            </div>
            
            <div>
              <h3 className="flex items-center text-lg font-medium text-gray-900 dark:text-white">
                <ChipIcon className="h-5 w-5 mr-2 text-indigo-500" />
                Dependencies
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {summary.dependencies.length > 0 ? (
                  summary.dependencies.map((dep, index) => (
                    <span 
                      key={index}
                      className="inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                    >
                      {dep}
                    </span>
                  ))
                ) : (
                  <p className="text-gray-500 dark:text-gray-400">No dependencies detected</p>
                )}
              </div>
            </div>
          </div>
          
          <div className="mt-8 flex justify-center">
            <button
              onClick={onStartLearning}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <CubeIcon className="h-5 w-5 mr-2" />
              Learn with AI
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
