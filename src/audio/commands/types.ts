import { uuid } from '@/utils/uuid';
import type { EditContext } from './EditContext';

export interface Selection {
  trackId: string | null;
  startTime: number;
  endTime: number;
}

export type CommandType =
  | 'cut'
  | 'deleteSelection'
  | 'splitAtPlayhead'
  | 'merge'
  | 'fadeIn'
  | 'fadeOut'
  | 'gain'
  | 'addClip'
  | 'removeClip'
  | 'moveClip'
  | 'addChapter'
  | 'updateChapter'
  | 'deleteChapter';

export interface IEditCommandHandlers {
  apply: (ctx: EditContext) => void;
  unapply: (ctx: EditContext) => void;
}

export interface IEditCommand {
  id: string;
  type: CommandType;
  payload: unknown;
  inversePayload: unknown;
  apply?: (ctx: EditContext) => void;
  unapply?: (ctx: EditContext) => void;
}

export function createCommand(
  type: CommandType,
  payload: unknown,
  inversePayload: unknown,
  handlers?: IEditCommandHandlers,
): IEditCommand {
  return {
    id: uuid(),
    type,
    payload,
    inversePayload,
    ...handlers,
  };
}
