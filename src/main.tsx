import {UiIcon} from './icons/UiIcon';
import {useI18n} from './i18n';
import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './inter-font.css';
import './cera-pro.css';
import './icons/ui-icons.css';
import 'flag-icons/css/flag-icons.min.css';
import { App } from './App';
import {PlatformProvider} from './platform/PlatformContext';
import {createElectronServices} from './platform/electron/createElectronServices';
import {createWebServices} from './platform/web/createWebServices';
import './styles.css';
import './settings-v08.css';
import './v09.css';
import './v010.css';
import './auth.css';
import './media-browser.css';
import './audio-browser.css';
import './background-audio.css';
import './background-audio-fixes.css';
import './audio-routing.css';
import './audio-equalizer.css';
import './menu-help-fixes.css';
import './media-browser-fixes.css';
import './media-upload-progress.css';
import './update-controls.css';
import './preview-workspace.css';
import './refinements.css';
import './help-v032.css';
import './v033.css';
import './history-rewards.css';
import './shared-device.css';
import './song-editor.css';
import './web-editor.css';
import './version53.css';
import './version54.css';
import './version55.css';
import './version57.css';
import './version58.css';
import './version59.css';
import './version70.css';
import './version71.css';
import './version75.css';
import './version78-events.css';
import './version78-announcements.css';
import './version79.css';
import './version80-announcements.css';
import './version80-events.css';
import './version80-workflow.css';
import './version80.css';
import './version81-layout.css';
import './v91.css';
import './v94.css';
import './operator-design.css';
import './native-feel.css';
import './settings-layout.css';
import './media-browser-modern.css';
import './operator-shell.css';
import './order-of-service-proclaim.css';
import './now-playing-designs.css';

function FatalRenderError({message}:{message:string}){const {tx}=useI18n();return <main className="fatal-render-error"><div><UiIcon name="error" /><h1>{tx("GottesdienstRegie konnte die Oberfläche nicht laden")}</h1><p>{message}</p><button onClick={()=>location.reload()}>{tx("ERNEUT LADEN")}</button></div></main>}

class AppErrorBoundary extends React.Component<React.PropsWithChildren,{error:string|null}>{
  state:{error:string|null}={error:null};
  static getDerivedStateFromError(error:unknown){return {error:error instanceof Error?error.message:String(error)}}
  componentDidCatch(error:unknown){console.error('GottesdienstRegie renderer error',error)}
  render(){return this.state.error?<FatalRenderError message={this.state.error}/>:this.props.children}
}

function requireDesktopBridge(){
  if(!window.desktop)throw new Error('Die Desktop-Verbindung konnte nicht initialisiert werden. Bitte starte GottesdienstRegie neu.');
  return window.desktop;
}
const services=__APP_TARGET__==='desktop'?createElectronServices(requireDesktopBridge()):createWebServices();
createRoot(document.getElementById('root')!).render(<React.StrictMode><PlatformProvider services={services}><AppErrorBoundary><App /></AppErrorBoundary></PlatformProvider></React.StrictMode>);
