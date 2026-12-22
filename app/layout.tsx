import '@fontsource/pixelify-sans/latin-400.css'
import '@fontsource/pixelify-sans/latin-700.css'
import './globals.css'
import {Workspace} from '../components/features/Workspace'
import './work.css'
export const metadata = { title: 'PixelQuest | UI Kit' }
export default function Layout({ children }: {children: React.ReactNode}) {
  return <html lang="en"><body><Workspace>{children}</Workspace></body></html>
}
