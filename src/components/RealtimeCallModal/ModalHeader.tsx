import React from 'react';

interface ModalHeaderProps {
  onCancel: () => void;
}

const ModalHeader: React.FC<ModalHeaderProps> = ({ onCancel }) => {
  return (
    <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-blue-50 to-purple-50">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">AI Sales Coach</h2>
        <p className="text-sm text-gray-600">Frontend-only real-time simulation</p>
      </div>
      <button
        onClick={onCancel}
        className="text-gray-400 hover:text-gray-600 text-3xl font-bold transition-colors"
      >
        &times;
      </button>
    </div>
  );
};

export default ModalHeader;

