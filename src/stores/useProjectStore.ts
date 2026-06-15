import { create } from 'zustand';
import type { Project, Track, AudioClip, AudioBufferEntity } from '@/types';
import { uuid } from '@/utils/uuid';
import { ProjectRepository } from '@/services/storage/ProjectRepository';
import { AudioDecoder } from '@/audio/decoder/AudioDecoder';
import { PeakCalculator } from '@/audio/decoder/PeakCalculator';
import { PeakBlobStorage } from '@/services/storage/PeakBlobStorage';

interface ProjectState {
  projects: Project[];
  currentProjectId: string | null;
  isLoading: boolean;
  error: string | null;
  loadProjects: () => Promise<void>;
  loadProject: (id: string) => Promise<void>;
  createProject: (name: string, audioFile?: File) => Promise<string | null>;
  deleteProject: (id: string) => Promise<void>;
  renameProject: (id: string, name: string) => Promise<void>;
}

const projectRepository = new ProjectRepository();

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProjectId: null,
  isLoading: false,
  error: null,

  loadProjects: async () => {
    set({ isLoading: true, error: null });
    try {
      const projects = await ProjectRepository.listProjects();
      set({ projects, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  loadProject: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const result = await ProjectRepository.getProject(id);
      if (result) {
        set({ currentProjectId: id, isLoading: false });
      } else {
        set({ error: 'Project not found', isLoading: false });
      }
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  createProject: async (name: string, audioFile?: File) => {
    set({ isLoading: true, error: null });
    try {
      const now = Date.now();
      const projectId = uuid();

      let tracks: Track[] = [];
      let clips: AudioClip[] = [];
      let buffers: AudioBufferEntity[] = [];
      let duration = 0;
      let sampleRate = 44100;

      if (audioFile) {
        const decoder = new AudioDecoder();
        const peakCalculator = new PeakCalculator();

        const { audioBuffer, fileName } = await decoder.decodeFile(audioFile);
        duration = audioBuffer.duration;
        sampleRate = audioBuffer.sampleRate;

        const { min, max, peakLevel } = await peakCalculator.calculatePeaks(audioBuffer);

        const bufferId = uuid();
        const buffer: AudioBufferEntity = {
          id: bufferId,
          projectId,
          fileName,
          sampleRate: audioBuffer.sampleRate,
          channels: audioBuffer.numberOfChannels,
          length: audioBuffer.length,
          duration: audioBuffer.duration,
          peakLevel,
        };
        buffers.push(buffer);

        await PeakBlobStorage.storePeaks(bufferId, min, max);

        const trackId = uuid();
        const track: Track = {
          id: trackId,
          projectId,
          name: 'Track 1',
          volume: 1,
          muted: false,
          solo: false,
          colorIndex: 0,
        };
        tracks.push(track);

        const clip: AudioClip = {
          id: uuid(),
          trackId,
          bufferId,
          sourceStart: 0,
          sourceDuration: audioBuffer.duration,
          timelineStart: 0,
          gain: 1,
          fadeIn: 0,
          fadeOut: 0,
          muted: false,
        };
        clips.push(clip);
      }

      const project: Project = {
        id: projectId,
        name,
        createdAt: now,
        updatedAt: now,
        duration,
        sampleRate,
      };

      await ProjectRepository.createProject(project, tracks, buffers, clips);

      set((state) => ({
        projects: [project, ...state.projects],
        currentProjectId: projectId,
        isLoading: false,
      }));

      return projectId;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  deleteProject: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await ProjectRepository.deleteProject(id);
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        currentProjectId: state.currentProjectId === id ? null : state.currentProjectId,
        isLoading: false,
      }));
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  renameProject: async (id: string, name: string) => {
    set({ isLoading: true, error: null });
    try {
      await ProjectRepository.updateProject({ id, name, updatedAt: Date.now() });
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === id ? { ...p, name, updatedAt: Date.now() } : p
        ),
        isLoading: false,
      }));
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },
}));
