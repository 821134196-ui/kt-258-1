import React, { useState } from 'react';
import { Pencil, Download, Trash2, Check, X } from 'lucide-react';
import type { Project } from '@/types';
import { formatTimeLong } from '@/utils/time';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Tooltip from '@/components/ui/Tooltip';
import Input from '@/components/ui/Input';

interface ProjectCardProps {
  project: Project;
  onOpen: () => void;
  onDelete: () => void;
  onRename: (name: string) => void;
  onExport: () => void;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onOpen,
  onDelete,
  onRename,
  onExport,
}) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(project.name);

  const handleRenameSubmit = () => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== project.name) {
      onRename(trimmed);
    } else {
      setRenameValue(project.name);
    }
    setIsRenaming(false);
  };

  const handleRenameCancel = () => {
    setRenameValue(project.name);
    setIsRenaming(false);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    if (isRenaming) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-action]')) return;
    onOpen();
  };

  return (
    <Card onClick={handleCardClick} className="flex flex-col h-full">
      <div className="flex-1 min-h-0">
        {isRenaming ? (
          <div className="flex items-center gap-2">
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRenameSubmit();
                if (e.key === 'Escape') handleRenameCancel();
              }}
              autoFocus
              className="flex-1"
            />
            <Button
              data-action="rename-confirm"
              size="icon"
              variant="primary"
              onClick={(e) => {
                e.stopPropagation();
                handleRenameSubmit();
              }}
            >
              <Check size={16} />
            </Button>
            <Button
              data-action="rename-cancel"
              size="icon"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                handleRenameCancel();
              }}
            >
              <X size={16} />
            </Button>
          </div>
        ) : (
          <h3 className="text-base font-semibold text-text-primary truncate mb-2">
            {project.name}
          </h3>
        )}
        <div className="text-sm text-text-secondary space-y-1">
          <div>{formatDate(project.updatedAt)}</div>
          <div className="font-mono">{formatTimeLong(project.duration)}</div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-1 pt-3 mt-3 border-t border-border-subtle">
        <Tooltip content="重命名">
          <Button
            data-action="rename"
            size="icon"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              setIsRenaming(true);
            }}
          >
            <Pencil size={16} />
          </Button>
        </Tooltip>
        <Tooltip content="导出">
          <Button
            data-action="export"
            size="icon"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              onExport();
            }}
          >
            <Download size={16} />
          </Button>
        </Tooltip>
        <Tooltip content="删除">
          <Button
            data-action="delete"
            size="icon"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 size={16} />
          </Button>
        </Tooltip>
      </div>
    </Card>
  );
};

export default ProjectCard;
