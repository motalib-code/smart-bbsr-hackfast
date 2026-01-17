import React, { useState, useEffect } from 'react';
import { Settings, Eye, Volume2, Palette, Type, Zap, Users, Baby, GraduationCap, Heart } from 'lucide-react';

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
    setLocalSetti