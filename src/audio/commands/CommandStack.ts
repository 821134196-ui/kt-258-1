import type { IEditCommand } from './types';
import type { EditContext } from './EditContext';

export class CommandStack {
  private undoStack: IEditCommand[] = [];
  private redoStack: IEditCommand[] = [];
  private listeners: Set<() => void> = new Set();

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  execute(command: IEditCommand, ctx: EditContext): void {
    if (command.apply) {
      command.apply(ctx);
    }
    this.redoStack.length = 0;
    this.undoStack.push(command);
    this.notify();
  }

  undo(ctx: EditContext): void {
    const command = this.undoStack.pop();
    if (!command) return;
    if (command.unapply) {
      command.unapply(ctx);
    }
    this.redoStack.push(command);
    this.notify();
  }

  redo(ctx: EditContext): void {
    const command = this.redoStack.pop();
    if (!command) return;
    if (command.apply) {
      command.apply(ctx);
    }
    this.undoStack.push(command);
    this.notify();
  }

  serialize(): { undoStackJson: string; redoStackJson: string } {
    const serializeStack = (stack: IEditCommand[]) => {
      return stack.map((cmd) => ({
        id: cmd.id,
        type: cmd.type,
        payload: cmd.payload,
        inversePayload: cmd.inversePayload,
      }));
    };
    return {
      undoStackJson: JSON.stringify(serializeStack(this.undoStack)),
      redoStackJson: JSON.stringify(serializeStack(this.redoStack)),
    };
  }

  deserialize(data: { undoStackJson: string; redoStackJson: string }): void {
    this.undoStack = JSON.parse(data.undoStackJson) as IEditCommand[];
    this.redoStack = JSON.parse(data.redoStackJson) as IEditCommand[];
    this.notify();
  }

  reset(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.notify();
  }
}
