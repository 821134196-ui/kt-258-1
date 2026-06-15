export class AudioDecoder {
  private static context: AudioContext | null = null;

  static getOfflineContext(): AudioContext {
    if (!AudioDecoder.context) {
      const AudioContextClass: typeof AudioContext =
        (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      AudioDecoder.context = new AudioContextClass();
    }
    return AudioDecoder.context;
  }

  async decodeFile(file: File): Promise<{ audioBuffer: AudioBuffer; fileName: string }> {
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(file);
    });

    const context = AudioDecoder.getOfflineContext();
    const audioBuffer = await context.decodeAudioData(arrayBuffer.slice(0));

    return {
      audioBuffer,
      fileName: file.name,
    };
  }
}
