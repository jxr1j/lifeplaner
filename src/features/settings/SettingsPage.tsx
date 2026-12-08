import { Archive, CalendarOff, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ListButton } from '../../components/fields';
import { Page, SectionTitle } from '../../components/Page';

export default function SettingsPage() {
  const navigate = useNavigate();
  return (
    <Page title="Einstellungen">
      <SectionTitle>Gewohnheiten</SectionTitle>
      <div className="divide-y divide-zinc-800 overflow-hidden rounded-2xl bg-zinc-900">
        <ListButton onClick={() => navigate('/settings/pauses')} right={<ChevronRight size={20} className="text-zinc-500" />}>
          <span className="flex items-center gap-3">
            <CalendarOff size={20} className="text-zinc-400" /> Pausen (Ferien, krank)
          </span>
        </ListButton>
        <ListButton onClick={() => navigate('/habits/archive')} right={<ChevronRight size={20} className="text-zinc-500" />}>
          <span className="flex items-center gap-3">
            <Archive size={20} className="text-zinc-400" /> Archiv
          </span>
        </ListButton>
      </div>
      <p className="mt-8 text-center text-xs text-zinc-600">Lifeplaner {__APP_VERSION__}</p>
    </Page>
  );
}
