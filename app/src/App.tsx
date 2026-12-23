import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { backFor, CARD_HASH, nextTrail, type Back } from "./back";
import { content as bundledContent } from "./content/bundled";
import type { Curriculum } from "./content/load";
import { wholeContent, type ContentSource } from "./content/source";
import { AllContent, useContent } from "./content/useContent";
import type { KeyValueStorage } from "./progress/store";
import { deviceId } from "./progress/store";
import { BackupReminder } from "./backup/BackupReminder";
import { saveFile, type SaveFile } from "./backup/saveFile";
import { HelpScreen, helpTopicFromHash } from "./help/HelpScreen";
import { Intro } from "./help/Intro";
import { SoundsPage } from "./help/SoundsPage";
import { hasSeenIntro, markIntroSeen, needsHomeScreen } from "./help/first-run";
import { InstallHint } from "./pwa/InstallHint";
import { Moved } from "./pwa/Moved";
import { OfflineStatus } from "./pwa/OfflineStatus";
import { Icon } from "./look/Icon";
import { useDownload } from "./pwa/useDownload";
import { useUpdate } from "./pwa/useUpdate";
import type { DownloadWatch, InstallOffer, UpdateWatch } from "./pwa/offers";
import { GrammarScreen } from "./patterns/GrammarScreen";
import { PatternsScreen } from "./patterns/PatternsScreen";
import { ProgressScreen } from "./progress-view/ProgressScreen";
import { UnitScreen } from "./progress-view/UnitScreen";
import {
  BACKUP_HASH,
  SCREENS,
  patternIdFromHash,
  progressUnitFromHash,
  screenFromHash,
  storyIdFromHash,
  type ScreenId,
  type TabId,
} from "./screens";
import { StoryScreen } from "./story/StoryScreen";
import { SettingsScreen } from "./settings/SettingsScreen";
import { saveSession } from "./today/stored-session";
import { TodayScreen } from "./today/TodayScreen";
import { useProgress, type Clock } from "./useProgress";

export interface AppProps {
  /** Where progress is kept; the browser's localStorage by default. */
  storage?: KeyValueStorage;
  clock?: Clock;
  /** A whole curriculum, or a source that loads it a unit at a time. */
  content?: Curriculum | ContentSource;
  install?: InstallOffer | undefined;
  update?: UpdateWatch | undefined;
  download?: DownloadWatch | undefined;
  /** Hands the learner a file; the browser's download or share by default. */
  save?: SaveFile;
  /** The address the app is opened at. */
  host?: string;
}

const systemClock: Clock = () => new Date();

/** The tab a screen belongs to: a story to the one it was opened from. */
function litTab(screen: ScreenId, back: Back): TabId {
  if (screen === "settings") return "today";
  if (screen === "grammar") return "patterns";
  if (screen !== "story") return screen;
  return screenFromHash(back.href) === "progress" ? "progress" : "today";
}

/** The four tabs: at the bottom of a phone, a menu at the side of a laptop. */
function Tabs({ lit }: { lit: TabId }) {
  return (
    <nav class="tabs" aria-label="Main">
      <strong class="tabs-brand">Redel</strong>
      {SCREENS.map(({ id, label }) => (
        <a key={id} href={`#/${id}`} aria-current={id === lit ? "page" : undefined} class="tab">
          <span class="tab-icon">
            <Icon name={id} />
          </span>
          {label}
        </a>
      ))}
    </nav>
  );
}

export function App({
  storage = localStorage,
  clock = systemClock,
  content = bundledContent,
  install,
  update,
  download,
  save = saveFile,
  host = location.hostname,
}: AppProps) {
  const [hash, setHash] = useState(location.hash);
  const screen: ScreenId = screenFromHash(hash);
  // The places visited, for Back: it returns to where the learner came from.
  const [trail, setTrail] = useState(() => nextTrail([], location.hash, false));
  const back = backFor(trail);
  const unit = progressUnitFromHash(hash);
  const [inSession, setInSession] = useState(false);
  // A card on screen when the learner leaves: Back returns to it.
  const onCardRef = useRef(false);
  const setOnCard = useCallback((onCard: boolean) => {
    onCardRef.current = onCard;
  }, []);
  useEffect(() => {
    const onHash = () => {
      setTrail((was) => nextTrail(was, location.hash, onCardRef.current));
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener("hashchange", onHash);
    return () => {
      removeEventListener("hashchange", onHash);
    };
  }, []);
  const [source] = useState(() => ("load" in content ? content : wholeContent(content)));
  const loaded = useContent(source);
  const handle = useProgress(storage, clock);
  // A story being read holds a new version back, as a session does.
  const updating = useUpdate(update, inSession || screen === "story");
  const downloaded = useDownload(download);
  const [device] = useState(() => deviceId(storage, () => crypto.randomUUID()));
  // Shown once on a device, over whatever screen opened; Help opens it again.
  const [intro, setIntro] = useState(() => !hasSeenIntro(storage));

  if (intro) {
    return (
      <div class="shell">
        <main class="screen">
          <Intro
            homeScreen={needsHomeScreen(install)}
            newPerDay={handle.progress.settings.newPerDay.value}
            onClose={() => {
              markIntroSeen(storage);
              setIntro(false);
              scrollTo(0, 0);
            }}
          />
        </main>
      </div>
    );
  }

  return (
    <div class="shell">
      {!inSession && <Tabs lit={litTab(screen, back)} />}
      <main class="screen">
        {handle.notice && (
          <p class="notice" role="alert">
            {handle.notice}
          </p>
        )}
        {screen === "today" && (
          <TodayScreen
            progress={handle.progress}
            curriculum={loaded.curriculum}
            need={loaded.need}
            loadFailed={loaded.failed}
            clock={clock}
            device={device}
            storage={storage}
            change={handle.change}
            restore={handle.restore}
            resume={hash === CARD_HASH}
            onSession={setInSession}
            onCard={setOnCard}
            updating={updating}
            aside={
              <>
                <Moved host={host} storage={storage} />
                <BackupReminder
                  progress={handle.progress}
                  storage={storage}
                  clock={clock}
                  save={save}
                />
                <OfflineStatus download={downloaded} storage={storage} />
                <InstallHint offer={install} storage={storage} />
              </>
            }
          />
        )}
        {screen === "story" && (
          <StoryScreen
            ladderId={storyIdFromHash(hash) ?? ""}
            curriculum={loaded.curriculum}
            need={loaded.need}
            loadFailed={loaded.failed}
            speed={handle.progress.settings.audioSpeed.value}
            back={back}
          />
        )}
        {screen === "settings" && (
          <SettingsScreen
            progress={handle.progress}
            clock={clock}
            change={handle.change}
            reset={() => {
              // An unfinished session would hold cards from the progress just wiped.
              saveSession(storage, undefined);
              handle.reset();
            }}
            storage={storage}
            save={save}
            back={back}
            atBackup={hash === BACKUP_HASH}
          />
        )}
        {screen === "help" && helpTopicFromHash(hash) === "sounds" && <SoundsPage back={back} />}
        {screen === "help" && helpTopicFromHash(hash) !== "sounds" && (
          <HelpScreen
            topic={helpTopicFromHash(hash)}
            onIntro={() => {
              setIntro(true);
              scrollTo(0, 0);
            }}
          />
        )}
        {screen === "progress" && (
          <AllContent title="Progress" source={source} handle={loaded}>
            {unit === undefined ? (
              <ProgressScreen
                progress={handle.progress}
                curriculum={loaded.curriculum}
                clock={clock}
              />
            ) : (
              <UnitScreen
                unit={unit}
                progress={handle.progress}
                curriculum={loaded.curriculum}
                back={back}
              />
            )}
          </AllContent>
        )}
        {screen === "patterns" && (
          <AllContent title="Patterns" source={source} handle={loaded}>
            <PatternsScreen
              progress={handle.progress}
              curriculum={loaded.curriculum}
              patternId={patternIdFromHash(hash)}
              back={back}
            />
          </AllContent>
        )}
        {screen === "grammar" && (
          <GrammarScreen
            patterns={loaded.curriculum.patterns}
            ladders={loaded.curriculum.ladders}
            back={back}
          />
        )}
      </main>
    </div>
  );
}
