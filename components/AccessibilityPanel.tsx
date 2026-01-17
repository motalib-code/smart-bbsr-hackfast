import React, { useState, useEffect } from 'react';
import { Settings, Eye, Volume2, Palette, Type, Zap, Users, Baby, GraduationCap, Heart, X } from 'lucide-react';

interface AccessibilitySettings {
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  contrast: 'normal' | 'high';
  animations: boolean;
  voiceGuidance: boolean;
  simpleMode: boolean;
  ageGroup: 'child' | 'teen' | 'adult' | 'senior';
  colorBlindFriendly: boolean;
}

interface AccessibilityPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AccessibilitySettings;
  onSettingsChange: (settings: AccessibilitySettings) => void;
}

const AccessibilityPanel: React.FC<AccessibilityPanelProps> = ({
  isOpen,
  onClose,
  settings,
  onSettingsChange
}) => {
  const [localSettings, setLocalSettings] = useState<AccessibilitySettings>(settings);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const updateSetting = <K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]) => {
    const newSettings = { ...localSettings, [key]: value };
    setLocalSettings(newSettings);
    onSettingsChange(newSettings);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-white dark:bg-gray-800 sticky top-0 z-10">
            <h2 className="text-xl font-bold flex items-center gap-2 text-gray-900 dark:text-white">
                <Settings className="w-6 h-6 text-blue-500" />
                Accessibility
            </h2>
            <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-500 dark:text-gray-400 transition-colors"
                aria-label="Close accessibility panel"
            >
                <X className="w-5 h-5" />
            </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
            {/* Font Size */}
            <div className="space-y-3">
                <label className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                    <Type className="w-5 h-5" />
                    Text Size
                </label>
                <div className="grid grid-cols-4 gap-2">
                    {(['small', 'medium', 'large', 'extra-large'] as const).map((size) => (
                        <button
                            key={size}
                            onClick={() => updateSetting('fontSize', size)}
                            className={`p-2 rounded-lg border transition-all ${
                                localSettings.fontSize === size
                                ? 'bg-blue-100 border-blue-500 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                            aria-label={`Set font size to ${size}`}
                        >
                            <span className={
                                size === 'small' ? 'text-xs' :
                                size === 'medium' ? 'text-sm' :
                                size === 'large' ? 'text-lg' : 'text-xl'
                            }>A</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Contrast */}
            <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                    <Eye className="w-5 h-5" />
                    High Contrast
                </label>
                <button
                    onClick={() => updateSetting('contrast', localSettings.contrast === 'normal' ? 'high' : 'normal')}
                    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                        localSettings.contrast === 'high' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                    aria-pressed={localSettings.contrast === 'high'}
                >
                    <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform shadow-sm ${
                        localSettings.contrast === 'high' ? 'translate-x-6' : ''
                    }`} />
                </button>
            </div>

            {/* Animations */}
            <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                    <Zap className="w-5 h-5" />
                    Reduce Animations
                </label>
                 <button
                    onClick={() => updateSetting('animations', !localSettings.animations)}
                    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                        !localSettings.animations ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                    aria-pressed={!localSettings.animations}
                >
                    <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform shadow-sm ${
                        !localSettings.animations ? 'translate-x-6' : ''
                    }`} />
                </button>
            </div>

             {/* Voice Guidance */}
             <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                    <Volume2 className="w-5 h-5" />
                    Voice Guidance
                </label>
                <button
                    onClick={() => updateSetting('voiceGuidance', !localSettings.voiceGuidance)}
                    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                        localSettings.voiceGuidance ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                    aria-pressed={localSettings.voiceGuidance}
                >
                    <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform shadow-sm ${
                        localSettings.voiceGuidance ? 'translate-x-6' : ''
                    }`} />
                </button>
            </div>

             {/* Simple Mode */}
             <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                    <Baby className="w-5 h-5" />
                    Simple Mode
                </label>
                <button
                    onClick={() => updateSetting('simpleMode', !localSettings.simpleMode)}
                    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                        localSettings.simpleMode ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                    aria-pressed={localSettings.simpleMode}
                >
                    <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform shadow-sm ${
                        localSettings.simpleMode ? 'translate-x-6' : ''
                    }`} />
                </button>
            </div>

            {/* Age Group */}
            <div className="space-y-3">
                 <label className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                    <Users className="w-5 h-5" />
                    Age Group
                </label>
                <div className="grid grid-cols-2 gap-2">
                    {[
                        { value: 'child', label: 'Child', icon: Baby },
                        { value: 'teen', label: 'Teen', icon: GraduationCap },
                        { value: 'adult', label: 'Adult', icon: Users },
                        { value: 'senior', label: 'Senior', icon: Heart }
                    ].map((option) => (
                        <button
                            key={option.value}
                            onClick={() => updateSetting('ageGroup', option.value as any)}
                            className={`p-3 rounded-lg border flex items-center gap-2 transition-all ${
                                localSettings.ageGroup === option.value
                                ? 'bg-blue-100 border-blue-500 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                        >
                            <option.icon className="w-4 h-4" />
                            <span className="text-sm font-medium">{option.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Color Blind */}
             <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                    <Palette className="w-5 h-5" />
                    Color Blind Friendly
                </label>
                <button
                    onClick={() => updateSetting('colorBlindFriendly', !localSettings.colorBlindFriendly)}
                    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                        localSettings.colorBlindFriendly ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                    aria-pressed={localSettings.colorBlindFriendly}
                >
                    <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform shadow-sm ${
                        localSettings.colorBlindFriendly ? 'translate-x-6' : ''
                    }`} />
                </button>
            </div>

        </div>
      </div>
    </div>
  );
};

export default AccessibilityPanel;
