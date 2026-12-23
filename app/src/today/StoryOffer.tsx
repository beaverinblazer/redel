import type { Curriculum } from "../content/load";
import { storyToOffer, type LadderInfo } from "../content/outline";
import { Row, Rows } from "../look/Rows";
import type { Progress } from "../progress/schema";

export const offerFor = (progress: Progress, curriculum: Curriculum) =>
  storyToOffer(curriculum.order, curriculum.ladders, (id) => progress.schedules[id] !== undefined);

/** The latest story whose sentences are all met, offered to be read and heard as one text. */
export function StoryOffer({ story }: { story: LadderInfo | undefined }) {
  if (!story) return null;
  return (
    <Rows>
      <Row
        icon="book"
        title="Read and listen to the whole story"
        about={
          <>
            Unit {story.unit}: <span lang="et">{story.title}</span>
          </>
        }
        href={`#/story/${story.id}`}
      />
    </Rows>
  );
}
