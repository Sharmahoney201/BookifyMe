import Modal, { ModalHeader } from './Modal';
import { useLibrary } from '../../context/LibraryContext';
import { useModal } from '../../context/ModalContext';

// `value` is the shelf_type sent to the backend.
const SHELF_OPTIONS = [
  {
    value: 'reading',
    icon: 'fa-book-open',
    title: 'Currently reading',
    description: 'Shows on your home page so you can pick it up again',
  },
  {
    value: 'wantToRead',
    icon: 'fa-bookmark',
    title: 'Want to read',
    description: 'Saved for later',
  },
  {
    value: 'finished',
    icon: 'fa-check',
    title: 'Reading history',
    description: "Books you've already finished",
  },
];

/** "Add to shelf" picker shown after pressing + on a book. */
export default function ShelfModal({ book }) {
  const { addBookToShelf } = useLibrary();
  const { closeModal } = useModal();

  const handleSelect = (shelfValue) => {
    addBookToShelf(book, shelfValue);
    closeModal();
  };

  return (
    <Modal id="shelf-modal" labelledBy="shelf-modal-title" onClose={closeModal}>
      <ModalHeader
        titleId="shelf-modal-title"
        title="Add to shelf"
        subtitle={book.title}
        onClose={closeModal}
      />

      <div id="shelf-options" className="shelf-options">
        {SHELF_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="shelf-option add-to-shelf-option"
            data-shelf={option.value}
            onClick={() => handleSelect(option.value)}
          >
            <span className="shelf-option-icon">
              <i className={`fas ${option.icon}`} />
            </span>
            <span>
              <strong>{option.title}</strong>
              <small>{option.description}</small>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
