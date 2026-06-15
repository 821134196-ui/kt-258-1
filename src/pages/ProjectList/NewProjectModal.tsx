import React, { useState, useRef } from 'react';
import { Upload, X, FileAudio } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, file?: File) => Promise<void>;
}

const ACCEPTED_TYPES = ['.mp3', '.wav', '.m4a', '.ogg'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const NewProjectModal: React.FC<NewProjectModalProps> = ({ open, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setName('');
    setNameError('');
    setFile(null);
    setIsLoading(false);
    setIsDragging(false);
  };

  const handleClose = () => {
    if (isLoading) return;
    reset();
    onClose();
  };

  const validateName = (value: string): boolean => {
    if (!value.trim()) {
      setNameError('工程名不能为空');
      return false;
    }
    setNameError('');
    return true;
  };

  const handleCreate = async () => {
    if (!validateName(name)) return;
    setIsLoading(true);
    try {
      await onCreate(name.trim(), file || undefined);
      reset();
      onClose();
    } catch {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (selectedFile: File | null) => {
    if (!selectedFile) return;
    const ext = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
    if (!ACCEPTED_TYPES.includes(ext)) {
      return;
    }
    setFile(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFileSelect(droppedFile || null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="新建工程"
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} disabled={isLoading}>
            取消
          </Button>
          <Button variant="primary" onClick={handleCreate} disabled={isLoading}>
            {isLoading ? '创建中...' : '创建'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="工程名称"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) validateName(e.target.value);
          }}
          onBlur={() => validateName(name)}
          error={nameError}
          placeholder="请输入工程名称"
          disabled={isLoading}
        />

        <div>
          <label className="block text-sm text-text-secondary mb-1.5">
            音频文件 <span className="text-text-muted">（可选）</span>
          </label>
          {!file ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'flex flex-col items-center justify-center py-8 px-4 border-2 border-dashed rounded-lg cursor-pointer transition-colors',
                isDragging
                  ? 'border-border-focus bg-bg-hover'
                  : 'border-border-default hover:border-border-focus hover:bg-bg-sub'
              )}
            >
              <Upload className="w-8 h-8 text-text-muted mb-2" />
              <p className="text-sm text-text-secondary mb-1">
                拖拽文件到此处，或点击选择
              </p>
              <p className="text-xs text-text-muted">
                支持 {ACCEPTED_TYPES.join(', ')} 格式
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-bg-sub border border-border-default rounded-lg">
              <div className="flex items-center gap-3 min-w-0">
                <FileAudio className="w-6 h-6 text-accent-wave flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm text-text-primary truncate">{file.name}</p>
                  <p className="text-xs text-text-muted">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setFile(null)}
                disabled={isLoading}
              >
                <X size={16} />
              </Button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
            className="hidden"
          />
        </div>
      </div>
    </Modal>
  );
};

export default NewProjectModal;
