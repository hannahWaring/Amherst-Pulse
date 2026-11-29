import { useState } from 'react';
import Toggle from './Toggle';
import SettingRow from './SettingRow';

const notificationOptions = [
  { id: 'eventReminders', label: 'Event reminders' },
  { id: 'clubUpdates', label: 'Club/event updates' },
];

export default function NotificationsTab() {
  const [enabled, setEnabled] = useState({
    eventReminders: true,
    clubUpdates: true,
  });

  return (
    <div className="flex flex-col">
      {notificationOptions.map((option) => (
        <SettingRow key={option.id} label={option.label}>
          <Toggle
            label={option.label}
            checked={enabled[option.id]}
            onChange={(value) => setEnabled((current) => ({ ...current, [option.id]: value }))}
          />
        </SettingRow>
      ))}
    </div>
  );
}
