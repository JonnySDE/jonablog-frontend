import { useEffect, useState } from 'react';
import { useAuthViewModel } from '@auth/viewmodel/useAuthViewModel';
import { LoginView } from '@auth/view/LoginView';
import { useCoreViewModel } from '@core/viewmodel/useCoreViewModel';
import { AppShell } from '@core/view/AppShell';
import { DashboardView } from '@dashboard/view/DashboardView';
import { EditorView } from '@editor/view/EditorView';
import { MediaView } from '@media/view/MediaView';
import { PagesView } from '@pages/view/PagesView';
import { PublishView } from '@publish/view/PublishView';
import { TaxonomyView } from '@taxonomy/view/TaxonomyView';
import { SYNC_ERROR_EVENT, templatesService } from '@templates/service/templates.service';
import { TemplatesView } from '@templates/view/TemplatesView';
import { ToastStack } from '@shared/view/ToastStack';
import { apiClient } from '@shared/service/api-client.service';

export function App() {
  const core = useCoreViewModel();
  const auth = useAuthViewModel(core.notify);
  const [templatesReady, setTemplatesReady] = useState(false);
  const [templatesError, setTemplatesError] = useState('');

  // Plantillas: se sincronizan con el CMS una vez iniciada la sesión
  useEffect(() => {
    if (auth.status !== 'authenticated') {
      setTemplatesReady(false);
      return;
    }
    let cancelled = false;
    templatesService
      .hydrateFromServer()
      .then(() => !cancelled && setTemplatesReady(true))
      .catch((e) => {
        if (cancelled) return;
        setTemplatesError(apiClient.describe(e));
        setTemplatesReady(true); // se puede trabajar con la copia local
      });
    return () => {
      cancelled = true;
    };
  }, [auth.status]);

  useEffect(() => {
    const onSyncError = (e: Event) => core.notify(String((e as CustomEvent).detail));
    window.addEventListener(SYNC_ERROR_EVENT, onSyncError);
    return () => window.removeEventListener(SYNC_ERROR_EVENT, onSyncError);
  }, [core]);

  if (auth.status === 'checking') {
    return <div className="boot-screen">Conectando con el CMS…</div>;
  }

  if (auth.status === 'anonymous') {
    return (
      <>
        <LoginView error={auth.error} busy={auth.busy} onLogin={auth.login} />
        <ToastStack toasts={core.toasts} />
      </>
    );
  }

  const renderModule = () => {
    switch (core.activeModule) {
      case 'dashboard':
        return <DashboardView onNotify={core.notify} onOpenEditor={core.openEditor} />;
      case 'templates':
        return templatesReady ? (
          <>
            {templatesError && <div className="boot-warning" role="alert">Plantillas sin sincronizar: {templatesError}</div>}
            <TemplatesView onOpenEditor={() => core.openEditor(null)} onToggleTheme={core.toggleTheme} onNotify={core.notify} />
          </>
        ) : (
          <div className="boot-screen inline">Cargando plantillas…</div>
        );
      case 'taxonomy':
        return <TaxonomyView onNotify={core.notify} />;
      case 'pages':
        return <PagesView onNotify={core.notify} />;
      case 'media':
        return <MediaView onNotify={core.notify} />;
      case 'publish':
        return <PublishView onNotify={core.notify} />;
      default:
        return (
          <EditorView
            postId={core.editingPostId}
            onPostIdChange={core.setEditingPostId}
            onBack={() => core.navigateTo('dashboard')}
            onToggleTheme={core.toggleTheme}
            onNotify={core.notify}
          />
        );
    }
  };

  return (
    <AppShell
      activeModule={core.activeModule}
      theme={core.theme}
      navCollapsed={core.navCollapsed}
      toasts={core.toasts}
      user={auth.user}
      onLogout={auth.logout}
      onNavigate={core.navigateTo}
      onToggleTheme={core.toggleTheme}
      onToggleNavCollapsed={core.toggleNavCollapsed}
    >
      {renderModule()}
    </AppShell>
  );
}

export default App;
