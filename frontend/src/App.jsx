import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { LibraryProvider } from './context/LibraryContext';
import { ModalProvider } from './context/ModalContext';
import Layout from './components/layout/Layout';
import ModalRoot from './components/modals/ModalRoot';
import GenreOnboardingGate from './components/recommendations/GenreOnboardingGate';
import ProtectedRoute from './routes/ProtectedRoute';
import HomePage from './pages/HomePage';
import ForYouPage from './pages/ForYouPage';
import BrowsePage from './pages/BrowsePage';
import CategoriesPage from './pages/CategoriesPage';
import MyBooksPage from './pages/MyBooksPage';
import CommunityPage from './pages/CommunityPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <HashRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <LibraryProvider>
              <ModalProvider>
                <Routes>
                  <Route element={<Layout />}>
                    <Route index element={<HomePage />} />
                    <Route
                      path="for-you"
                      element={
                        <ProtectedRoute>
                          <ForYouPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="browse" element={<BrowsePage />} />
                    <Route path="categories" element={<CategoriesPage />} />
                    <Route
                      path="my-books"
                      element={
                        <ProtectedRoute>
                          <MyBooksPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="community" element={<CommunityPage />} />
                    <Route
                      path="profile"
                      element={
                        <ProtectedRoute>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Route>
                </Routes>

                <ModalRoot />
                <GenreOnboardingGate />
              </ModalProvider>
            </LibraryProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </HashRouter>
  );
}
