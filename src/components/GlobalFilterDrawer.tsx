import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertySearchPanel } from './PropertySearchPanel';

export const GlobalFilterDrawer: React.FC = () => {
  const { filterBarOpen, setFilterBarOpen, navigate } = useApp();

  return (
    <AnimatePresence>
      {filterBarOpen && (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 top-[128px] sm:top-[138px] lg:top-[98px] z-35 px-4 sm:px-8"
        >
          <div className="mx-auto max-w-[1440px] relative">
            <button
              type="button"
              onClick={() => setFilterBarOpen(false)}
              aria-label="Close filters"
              className="absolute -top-2.5 right-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F3ED] text-[#18221B] shadow-md hover:bg-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <PropertySearchPanel
              compact={false}
              darkSurface
              onSubmitSearch={() => {
                setFilterBarOpen(false);
                navigate('/properties');
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
