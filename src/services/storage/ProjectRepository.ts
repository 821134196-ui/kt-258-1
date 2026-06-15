import { DBWrapper } from './IDBService';
import type { Project, Track, AudioClip, Chapter, AudioBufferEntity, CommandSnapshot } from '@/types';

interface CommandSnapshotData {
  undoStackJson: string;
  redoStackJson: string;
  version: number;
}

export class ProjectRepository {
  static async listProjects(): Promise<Project[]> {
    const projects = await DBWrapper.getAll<Project>('projects');
    return projects.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  static async getProject(
    id: string
  ): Promise<{
    project: Project;
    tracks: Track[];
    clips: AudioClip[];
    chapters: Chapter[];
    buffers: AudioBufferEntity[];
  } | null> {
    const project = await DBWrapper.get<Project>('projects', id);
    if (!project) {
      return null;
    }
    const [tracks, chapters, buffers] = await Promise.all([
      DBWrapper.getFromIndex<Track>('tracks', 'projectId', id),
      DBWrapper.getFromIndex<Chapter>('chapters', 'projectId', id),
      DBWrapper.getFromIndex<AudioBufferEntity>('audioBuffers', 'projectId', id),
    ]);
    const trackIds = tracks.map((t) => t.id);
    const clipPromises = trackIds.map((trackId) =>
      DBWrapper.getFromIndex<AudioClip>('audioClips', 'trackId', trackId)
    );
    const clipArrays = await Promise.all(clipPromises);
    const clips = clipArrays.flat();
    return { project, tracks, clips, chapters, buffers };
  }

  static async createProject(
    project: Project,
    tracks: Track[],
    buffers: AudioBufferEntity[],
    clips: AudioClip[]
  ): Promise<void> {
    await DBWrapper.put('projects', project);
    if (tracks.length > 0) {
      await DBWrapper.putMany('tracks', tracks);
    }
    if (buffers.length > 0) {
      await DBWrapper.putMany('audioBuffers', buffers);
    }
    if (clips.length > 0) {
      await DBWrapper.putMany('audioClips', clips);
    }
  }

  static async updateProject(project: Partial<Project> & { id: string }): Promise<void> {
    const existing = await DBWrapper.get<Project>('projects', project.id);
    if (!existing) {
      return;
    }
    const updated: Project = { ...existing, ...project };
    await DBWrapper.put('projects', updated);
  }

  static async deleteProject(id: string): Promise<void> {
    await DBWrapper.delete('projects', id);
    await DBWrapper.deleteFromIndex('tracks', 'projectId', id);
    await DBWrapper.deleteFromIndex('audioBuffers', 'projectId', id);
    await DBWrapper.deleteFromIndex('chapters', 'projectId', id);
    await DBWrapper.delete('commandSnapshots', id);
    const tracks = await DBWrapper.getFromIndex<Track>('tracks', 'projectId', id);
    for (const track of tracks) {
      await DBWrapper.deleteFromIndex('audioClips', 'trackId', track.id);
    }
  }

  static async saveClips(clips: AudioClip[]): Promise<void> {
    if (clips.length === 0) {
      return;
    }
    await DBWrapper.putMany('audioClips', clips);
  }

  static async saveChapters(chapters: Chapter[]): Promise<void> {
    if (chapters.length === 0) {
      return;
    }
    await DBWrapper.putMany('chapters', chapters);
  }

  static async saveTracks(tracks: Track[]): Promise<void> {
    if (tracks.length === 0) {
      return;
    }
    await DBWrapper.putMany('tracks', tracks);
  }

  static async saveCommandSnapshot(
    projectId: string,
    snapshot: CommandSnapshotData
  ): Promise<void> {
    const data: CommandSnapshot = { projectId, ...snapshot };
    await DBWrapper.put('commandSnapshots', data);
  }

  static async getCommandSnapshot(
    projectId: string
  ): Promise<CommandSnapshotData | null> {
    const snapshot = await DBWrapper.get<CommandSnapshot>('commandSnapshots', projectId);
    if (!snapshot) {
      return null;
    }
    const { undoStackJson, redoStackJson, version } = snapshot;
    return { undoStackJson, redoStackJson, version };
  }

  static async saveBuffer(buffer: AudioBufferEntity): Promise<void> {
    await DBWrapper.put('audioBuffers', buffer);
  }

  static async getBuffer(id: string): Promise<AudioBufferEntity | null> {
    const buffer = await DBWrapper.get<AudioBufferEntity>('audioBuffers', id);
    return buffer ?? null;
  }
}

export const projectRepository = new ProjectRepository();
