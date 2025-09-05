import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileMenu from './MobileMenu';
import { useSelector } from 'react-redux';

const Layout = () => {
  const { sidebarOpen, mobileMenuOpen } = useSelector((state) => state.ui);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-gray-600 bg-opacity-75" />
        </div>
      )}

      {/* Mobile menu */}
      <MobileMenu />

      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div className={`lg:pl-64 flex flex-col min-h-screen transition-all duration-300 ${
        sidebarOpen ? 'lg:pl-64' : 'lg:pl-16'
      }`}>
        {/* Header */}
        <Header />

        {/* Page content */}
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
