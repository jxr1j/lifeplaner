import { useLiveQuery } from 'dexie-react-hooks';
import { Page } from '../../components/Page';
import { db } from '../../db/db';
import { PauseEditor } from '../habits/PauseEditor';

export default function PausesPage() {
  const pauses = useLiveQuery(() => db.pauses.toArray(), []);
  return (
    <Page title="Pausen" back>
      <p className="mb-4 px-1 text-zinc-400">
        Krank oder in den Ferien? Eine Pause hier gilt für alle Gewohnheiten: Pausierte Tage brechen keine Serie und zählen nicht in die Quote. Pausen für
        einzelne Gewohnheiten legst du in deren Statistik fest.
      </p>
      {pauses && <PauseEditor habitId={null} pauses={pauses} />}
    </Page>
  );
}
