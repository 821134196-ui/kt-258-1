import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Keyboard, Waves, Loader2 } from 'lucide-react';
import { useProjectStore } from '@/stores/useProjectStore';
import { useUIStore } from '@/stores/useUIStore';
import { HotkeyManager } from '@/services/hotkeys/HotkeyManager';
import { ProjectRepository } from '@/services/storage/ProjectRepository';
import { ProjectExporter } from '@/audio/export/ProjectExporter';
import Button from '@/components/ui/Button';
import Tooltip from '@/components/ui/Tooltip';
import ProjectCard from './ProjectCard';
import NewProjectModal from './NewProjectModal';
import ShortcutsModal from './ShortcutsModal';
import type { Project } from '@/types';

const hotkeyManager = new HotkeyManager();

const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const projects = useProjectStore((s) => s.projects);
  const isLoading = useProjectStore((s) => s.isLoading);
  const loadProjects = useProjectStore((s) => s.loadProjects);
  const createProject = useProjectStore((s) => s.createProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);
  const renameProject = useProjectStore((s) => s.renameProject);
  const toggleShortcutsModal = useUIStore((s) => s.toggleShortcutsModal);

  const [showNewProject, setShowNewProject] = useState(false);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    const detach = hotkeyManager.attach(window);
    hotkeyManager.bind('newProject', () => setShowNewProject(true));

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        setShowNewProject(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      detach();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleOpenProject = (id: string) => {
    navigate(`/editor/${id}`);
  };

  const handleCreateProject = async (name: string, file?: File) => {
    const projectId = await createProject(name, file);
    if (projectId) {
      navigate(`/editor/${projectId}`);
    }
  };

  const handleDeleteProject = async (project: Project) => {
    if (window.confirm(`确定要删除工程"${project.name}"吗？此操作不可撤销。`)) {
      await deleteProject(project.id);
    }
  };

  const handleRenameProject = async (projectId: string, name: string) => {
    await renameProject(projectId, name);
  };

  const handleExportProject = async (project: Project) => {
    const data = await ProjectRepository.getProject(project.id);
    if (!data) return;
    const exporter = new ProjectExporter();
    const json = exporter.exportToJSON(
      data.project,
      data.tracks,
      data.clips,
      data.chapters,
      data.buffers
    );
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-bg-base text-text-primary">
      <header className="flex items-center justify-between px-6 py-4 border-b border-border-default bg-bg-panel">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-accent-button text-text-inverse">
            <Waves size={20} />
          </div>
          <h1 className="text-xl font-bold">Podcast Editor</h1>
        </div>
        <div className="flex items-center gap-2">
          <Tooltip content="快捷键">
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleShortcutsModal}
            >
              <Keyboard size={18} />
            </Button>
          </Tooltip>
          <Button
            variant="primary"
            icon={<Plus size={18} />}
            onClick={() => setShowNewProject(true)}
          >
            新建工程
          </Button>
        </div>
      </header>

      <main className="flex-1 overflow-auto p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex items-center gap-2 text-text-secondary">
              <Loader2 className="animate-spin" size={20} />
              <span>加载中...</span>
            </div>
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-bg-panel border border-border-default mb-4">
              <Waves className="text-text-muted" size={32} />
            </div>
            <p className="text-lg text-text-secondary mb-4">暂无工程</p>
            <Button
              variant="primary"
              icon={<Plus size={18} />}
              onClick={() => setShowNewProject(true)}
            >
              新建工程
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onOpen={() => handleOpenProject(project.id)}
                onDelete={() => handleDeleteProject(project)}
                onRename={(name) => handleRenameProject(project.id, name)}
                onExport={() => handleExportProject(project)}
              />
            ))}
          </div>
        )}
      </main>

      <NewProjectModal
        open={showNewProject}
        onClose={() => setShowNewProject(false)}
        onCreate={handleCreateProject}
      />
      <ShortcutsModal />
    </div>
  );
};

export default ProjectList;
