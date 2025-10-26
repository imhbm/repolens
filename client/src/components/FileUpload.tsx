import { useCallback, useState } from "react";
import { Upload, X, FileCode, FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface FileData {
  path: string;
  content: string;
}

interface FileUploadProps {
  onFilesSelected: (files: FileData[]) => void;
  maxSize?: number;
  isUploading?: boolean;
}

export function FileUpload({ onFilesSelected, maxSize = 300 * 1024 * 1024, isUploading = false }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<FileData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [totalFilesFound, setTotalFilesFound] = useState(0);
  const [selectedFolders, setSelectedFolders] = useState<string[]>([]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragging(true);
    } else if (e.type === "dragleave") {
      setIsDragging(false);
    }
  }, []);

  const processFiles = async (files: FileList) => {
    setError(null);
    setUploadProgress(0);
    setCurrentFileIndex(0);
    setTotalFilesFound(files.length);
    const fileArray = Array.from(files);
    
    console.log(`📂 Processing ${fileArray.length} files...`);
    
    const totalSize = fileArray.reduce((acc, file) => acc + file.size, 0);
    console.log(`📊 Total size: ${(totalSize / (1024 * 1024)).toFixed(2)} MB`);
    
    if (totalSize > maxSize) {
      const errorMsg = `Total size (${(totalSize / (1024 * 1024)).toFixed(2)}MB) exceeds ${Math.round(maxSize / (1024 * 1024))}MB limit`;
      setError(errorMsg);
      console.error(errorMsg);
      return;
    }

    const allowedExts = ['.py', '.js', '.ts', '.tsx', '.java', '.md', '.json', '.yml', '.yaml', '.xml', '.gradle', '.mjs', '.cjs'];
    const filteredFiles = fileArray.filter(file => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      return allowedExts.includes(ext);
    });
    
    console.log(`✅ Filtered to ${filteredFiles.length} valid files (from ${fileArray.length})`);

    if (filteredFiles.length === 0) {
      setError('No valid code files found. Supported formats: .py, .js, .ts, .tsx, .java, .md, .json, .yml, .yaml, .xml, .gradle');
      return;
    }

    const processedFiles: FileData[] = [];
    const totalFiles = filteredFiles.length;
    
    for (let i = 0; i < filteredFiles.length; i++) {
      const file = filteredFiles[i];
      setCurrentFileIndex(i + 1);
      setUploadProgress(Math.round(((i + 1) / totalFiles) * 100));
      
      const content = await file.text();
      const path = (file as any).webkitRelativePath || file.name;
      processedFiles.push({ path, content });
      
      if (i % 10 === 0) {
        console.log(`Processing file ${i + 1}/${totalFiles}: ${path}`);
      }
    }
    
    console.log(`✅ Successfully processed ${processedFiles.length} files`);

    // Merge with existing files instead of replacing
    setSelectedFiles(prev => {
      const existingPaths = new Set(prev.map(f => f.path));
      const newFiles = processedFiles.filter(f => !existingPaths.has(f.path));
      const merged = [...prev, ...newFiles];
      return merged;
    });
    
    // Reset progress after a short delay
    setTimeout(() => {
      setUploadProgress(0);
      setCurrentFileIndex(0);
      
      // Call onFilesSelected after state update is complete
      setSelectedFiles(currentFiles => {
        onFilesSelected(currentFiles);
        return currentFiles;
      });
    }, 100);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const items = Array.from(e.dataTransfer.items);
    const files: File[] = [];
    
    items.forEach(item => {
      const file = item.getAsFile();
      if (file) files.push(file);
    });

    if (files.length > 0) {
      const dt = new DataTransfer();
      files.forEach(file => dt.items.add(file));
      processFiles(dt.files);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  };
  
  const handleFolderInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      // Get unique folder paths from the files
      const files = Array.from(e.target.files);
      const folders = new Set<string>();
      files.forEach(file => {
        const path = (file as any).webkitRelativePath || file.name;
        const folderPath = path.split('/')[0];
        if (folderPath) folders.add(folderPath);
      });
      
      const newFolders = Array.from(folders);
      setSelectedFolders(prev => {
        const combined = [...prev, ...newFolders];
        return Array.from(new Set(combined));
      });
      
      processFiles(e.target.files);
    }
  };
  
  const addMoreFolders = () => {
    document.getElementById('folder-input')?.click();
  };
  
  const removeFolderSelection = (folderName: string) => {
    setSelectedFolders(prev => prev.filter(f => f !== folderName));
    
    // Filter out files from this folder
    const filteredFiles = selectedFiles.filter(file => {
      const folderPath = file.path.split('/')[0];
      return folderPath !== folderName;
    });
    
    setSelectedFiles(filteredFiles);
    onFilesSelected(filteredFiles);
  };

  const removeFile = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    onFilesSelected(newFiles);
  };

  return (
    <div className="space-y-4" data-testid="file-upload-container">
      <Card
        className={`p-8 border-2 border-dashed transition-colors ${
          isDragging ? "border-primary bg-primary/5" : "border-border"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center justify-center min-h-48">
          <Upload className="w-16 h-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">Upload Repository</h3>
          <p className="text-sm text-muted-foreground mb-4 text-center max-w-sm">
            Select specific folders to upload (e.g., client, server)
          </p>
          <div className="flex gap-2 mb-2">
            <label htmlFor="folder-input">
              <Button 
                variant="default" 
                className="w-full"
                type="button"
                onClick={() => document.getElementById('folder-input')?.click()}
                data-testid="button-browse-folders"
                disabled={isUploading || uploadProgress > 0}
              >
                <FolderPlus className="w-4 h-4 mr-2" />
                {selectedFolders.length > 0 ? 'Add More Folders' : 'Select Folders'}
              </Button>
            </label>
            <label htmlFor="file-input">
              <Button 
                variant="outline" 
                className="w-full"
                type="button"
                onClick={() => document.getElementById('file-input')?.click()}
                data-testid="button-browse-files"
                disabled={isUploading || uploadProgress > 0}
              >
                <FileCode className="w-4 h-4 mr-2" />
                {uploadProgress > 0 && uploadProgress < 100 ? 'Processing...' : 'Browse Files'}
              </Button>
            </label>
          </div>
          <input
            id="folder-input"
            type="file"
            multiple
            // @ts-ignore
            webkitdirectory="true"
            directory=""
            className="hidden"
            onChange={handleFolderInput}
            data-testid="input-folder"
            disabled={isUploading}
          />
          <input
            id="file-input"
            type="file"
            multiple
            className="hidden"
            onChange={handleFileInput}
            data-testid="input-file"
            disabled={isUploading}
          />
          {error && (
            <p className="text-sm text-destructive mt-4" data-testid="text-upload-error">
              {error}
            </p>
          )}
          
          {/* Progress bar for file processing */}
          {uploadProgress > 0 && uploadProgress < 100 && (
            <div className="w-full max-w-md mt-4 space-y-2">
              <Progress value={uploadProgress} className="h-2" />
              <p className="text-xs text-muted-foreground text-center">
                Processing file {currentFileIndex} of {totalFilesFound}
              </p>
            </div>
          )}
          
          {/* Progress bar for upload to server */}
          {isUploading && (
            <div className="w-full max-w-md mt-4 space-y-2">
              <Progress value={100} className="h-2 animate-pulse" />
              <p className="text-xs text-muted-foreground text-center">
                Uploading to server...
              </p>
            </div>
          )}
        </div>
      </Card>

      {selectedFolders.length > 0 && (
        <div className="space-y-2" data-testid="selected-folders-list">
          <p className="text-sm font-medium">
            {selectedFolders.length} folder{selectedFolders.length !== 1 ? 's' : ''} selected
          </p>
          <div className="flex flex-wrap gap-2">
            {selectedFolders.map((folder, index) => (
              <Badge 
                key={index} 
                variant="default" 
                className="pr-1"
                data-testid={`badge-folder-${index}`}
              >
                <FolderPlus className="w-3 h-3 mr-1" />
                <span>{folder}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-4 w-4 ml-1"
                  onClick={() => removeFolderSelection(folder)}
                  data-testid={`button-remove-folder-${index}`}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="space-y-2" data-testid="selected-files-list">
          <p className="text-sm font-medium">
            {selectedFiles.length} files selected
          </p>
          <div className="flex flex-wrap gap-2">
            {selectedFiles.slice(0, 10).map((file, index) => (
              <Badge 
                key={index} 
                variant="secondary" 
                className="pr-1"
                data-testid={`badge-file-${index}`}
              >
                <span className="max-w-48 truncate">{file.path}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-4 w-4 ml-1"
                  onClick={() => removeFile(index)}
                  data-testid={`button-remove-file-${index}`}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
            {selectedFiles.length > 10 && (
              <Badge variant="outline" data-testid="badge-more-files">
                +{selectedFiles.length - 10} more
              </Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
