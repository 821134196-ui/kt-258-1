import type { Chapter } from '@/types';

export class ChapterExporter {
  static toJSON(chapters: Chapter[]): string {
    const data = chapters.map(({ time, title, description }) => ({
      time,
      title,
      description,
    }));
    return JSON.stringify(data, null, 2);
  }

  private static formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  static toMarkdown(chapters: Chapter[]): string {
    return chapters
      .map((c) => {
        const time = ChapterExporter.formatTime(c.time);
        const desc = c.description ? ` - ${c.description}` : '';
        return `- [${time}] ${c.title}${desc}`;
      })
      .join('\n');
  }

  static toPodcastNamespace(chapters: Chapter[]): string {
    const chapterXml = chapters
      .map((c) => {
        const escTitle = c.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const escDesc = c.description.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const timeStr = ChapterExporter.formatTime(c.time);
        return `  <psc:chapter start="${timeStr}" title="${escTitle}"${c.description ? ` description="${escDesc}"` : ''}/>`;
      })
      .join('\n');
    return `<psc:chapters xmlns:psc="https://podcastindex.org/namespace/1.0">\n${chapterXml}\n</psc:chapters>`;
  }
}
