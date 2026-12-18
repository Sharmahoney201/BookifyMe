import { useModal } from '../../context/ModalContext';
import AuthModal from './AuthModal';
import ShelfModal from './ShelfModal';
import PreviewModal from './PreviewModal';

/** Renders whichever global modal is currently open. */
export default function ModalRoot() {
  const { modal } = useModal();

  switch (modal.type) {
    case 'auth':
      return <AuthModal initialTab={modal.tab} />;
    case 'shelf':
      return <ShelfModal book={modal.book} />;
    case 'preview':
      return <PreviewModal book={modal.book} />;
    default:
      return null;
  }
}
