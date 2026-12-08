const all = ['Technique is correct', 'Steps match the video', 'Safety guidance is enough', 'No medical or injury claims', 'Video is public and plays'];
const video = new Set(['Steps match the video', 'Video is public and plays']);

/** What a reviewer ticks before publishing. A lesson with no video, such as a movement card, has no video to check. */
export function checksFor(hasVideo: boolean): string[] {
  return hasVideo ? all : all.filter((c) => !video.has(c));
}
