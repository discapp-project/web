'use client';

import { useState } from 'react';
import { Copy } from 'lucide-react';

const mentionTypes = [
  { value: 'user', label: 'User' },
  { value: 'role', label: 'Role' },
  { value: 'channel', label: 'Channel' },
  { value: 'navigation', label: 'Server navigation' },
  { value: 'command', label: 'Slash command' },
  { value: 'game-profile', label: 'Game profile' },
  { value: 'emoji', label: 'Custom emoji' },
  { value: 'everyone', label: '@everyone' },
  { value: 'here', label: '@here' },
] as const;

const navigationTypes = [
  { value: 'customize', label: 'Customize' },
  { value: 'browse', label: 'Browse' },
  { value: 'guide', label: 'Guide' },
  { value: 'linked-roles', label: 'Linked Roles' },
  { value: 'linked-roles-role', label: 'Linked Roles (specific role)' },
  { value: 'home', label: 'Home' },
] as const;

type MentionType = typeof mentionTypes[number]['value'];

const isValidSnowflake = (value: string) => /^\d{17,20}$/.test(value.trim());

const isValidEmojiName = (value: string) => /^[\w]{2,32}$/u.test(value.trim());

const isValidCommandPath = (value: string) => {
  const segments = value.trim().split(/\s+/);
  return segments.length >= 1
    && segments.length <= 3
    && segments.every((segment) => /^[a-z0-9_-]{1,32}$/i.test(segment));
};

export default function MentionGenerator() {
  const [mentionType, setMentionType] = useState<MentionType>('user');
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [navigationType, setNavigationType] = useState<(typeof navigationTypes)[number]['value']>('customize');
  const [isAnimated, setIsAnimated] = useState(false);
  const [isNicknameStyle, setIsNicknameStyle] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const needsId = ['user', 'role', 'channel', 'emoji', 'command', 'game-profile'].includes(mentionType)
    || (mentionType === 'navigation' && navigationType === 'linked-roles-role');
  const isIdValid = !needsId || isValidSnowflake(id);
  const needsName = mentionType === 'emoji' || mentionType === 'command';
  const isNameValid = mentionType === 'emoji'
    ? isValidEmojiName(name)
    : mentionType === 'command'
      ? isValidCommandPath(name)
      : true;
  const canGenerate = (!needsId || isIdValid) && isNameValid;

  const generatedMention = !canGenerate
    ? ''
    : mentionType === 'user'
      ? `<@${isNicknameStyle ? '!' : ''}${id.trim()}>`
      : mentionType === 'role'
        ? `<@&${id.trim()}>`
        : mentionType === 'channel'
          ? `<#${id.trim()}>`
          : mentionType === 'emoji'
            ? `<${isAnimated ? 'a' : ''}:${name.trim()}:${id.trim()}>`
            : mentionType === 'command'
              ? `</${name.trim().split(/\s+/).join(' ')}:${id.trim()}>`
              : mentionType === 'navigation'
                ? navigationType === 'linked-roles-role'
                  ? `<id:linked-roles:${id.trim()}>`
                  : `<id:${navigationType}>`
                : mentionType === 'game-profile'
                  ? `<@$${id.trim()}>`
                  : mentionType === 'everyone'
                    ? '@everyone'
                    : '@here';

  const copyMention = async () => {
    try {
      await navigator.clipboard.writeText(generatedMention);
      setCopyStatus('success');
    } catch {
      setCopyStatus('error');
    }
  };

  const updateType = (value: string) => {
    setMentionType(value as MentionType);
    setId('');
    setName('');
    setCopyStatus('idle');
  };

  return (
    <main className="tool-page">
      <header className="tool-page-heading">
        <h1>Mention Generator</h1>
        <p>Build mention syntax for Discord users, roles, channels, navigation, commands, game profiles, and emojis.</p>
      </header>

      <section className="tool-panel mention-panel" aria-label="Mention settings">
        <div className={`mention-fields${needsId ? '' : ' mention-fields-single'}`}>
          <div className="tool-field">
            <label htmlFor="mention-type">Mention type</label>
            <select className="tool-select" id="mention-type" value={mentionType} onChange={(event) => updateType(event.target.value)}>
              {mentionTypes.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>

          {mentionType === 'navigation' && (
            <div className="tool-field">
              <label htmlFor="navigation-type">Navigation target</label>
              <select
                className="tool-select"
                id="navigation-type"
                value={navigationType}
                onChange={(event) => {
                  setNavigationType(event.target.value as (typeof navigationTypes)[number]['value']);
                  setId('');
                  setCopyStatus('idle');
                }}
              >
                {navigationTypes.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          )}

          {needsId && (
            <div className="tool-field">
              <label htmlFor="mention-id">{mentionType === 'emoji' ? 'Emoji ID' : mentionType === 'command' ? 'Command ID' : mentionType === 'navigation' ? 'Role ID' : mentionType === 'game-profile' ? 'Game ID' : `${mentionType[0].toUpperCase()}${mentionType.slice(1)} ID`}</label>
              <input
                className="tool-input"
                id="mention-id"
                inputMode="numeric"
                maxLength={20}
                value={id}
                placeholder="123456789012345678"
                onChange={(event) => {
                  setId(event.target.value);
                  setCopyStatus('idle');
                }}
                aria-invalid={Boolean(id) && !isIdValid}
              />
              {Boolean(id) && !isIdValid && <span className="mention-field-error">Enter a valid Discord snowflake ID containing 17 to 20 digits.</span>}
            </div>
          )}

          {needsName && (
            <div className="tool-field mention-wide-field">
              <label htmlFor="mention-name">{mentionType === 'emoji' ? 'Emoji name' : 'Command name or path'}</label>
              <input
                className="tool-input"
                id="mention-name"
                maxLength={mentionType === 'emoji' ? 32 : 98}
                value={name}
                placeholder={mentionType === 'emoji' ? 'party_blob' : 'help or admin ban'}
                onChange={(event) => {
                  setName(event.target.value);
                  setCopyStatus('idle');
                }}
                aria-invalid={Boolean(name) && !isNameValid}
              />
              {Boolean(name) && !isNameValid && (
                <span className="mention-field-error">
                  {mentionType === 'emoji'
                    ? 'Emoji names must contain 2 to 32 letters, numbers, or underscores.'
                    : 'Use 1 to 3 command segments, each 1 to 32 letters, numbers, underscores, or hyphens.'}
                </span>
              )}
            </div>
          )}
        </div>

        {mentionType === 'user' && (
          <label className="mention-checkbox">
            <input type="checkbox" checked={isNicknameStyle} onChange={(event) => { setIsNicknameStyle(event.target.checked); setCopyStatus('idle'); }} />
            Use nickname-style syntax (&lt;@!ID&gt;)
          </label>
        )}

        {mentionType === 'emoji' && (
          <label className="mention-checkbox">
            <input type="checkbox" checked={isAnimated} onChange={(event) => { setIsAnimated(event.target.checked); setCopyStatus('idle'); }} />
            Animated emoji
          </label>
        )}

        <div className="mention-output-row">
          <code className="tool-code-output" aria-label="Generated mention">{generatedMention || 'Enter the required details to generate a mention.'}</code>
          <button className="tool-button tool-button-primary" type="button" onClick={copyMention} disabled={!canGenerate}>
            <Copy size={15} aria-hidden="true" /> {copyStatus === 'success' ? 'Copied' : 'Copy mention'}
          </button>
        </div>
        <p className="tool-status" role="status" aria-live="polite">
          {copyStatus === 'success'
            ? 'Mention syntax copied to clipboard.'
            : copyStatus === 'error'
              ? 'Clipboard access failed. Select and copy the mention manually.'
              : mentionType === 'everyone' || mentionType === 'here'
                ? 'These broadcast mentions can notify many members when sent in Discord.'
                : 'Paste the generated syntax into a Discord message.'}
        </p>
      </section>
    </main>
  );
}