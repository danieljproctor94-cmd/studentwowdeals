import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface ThemedSelectOption<T extends string = string> {
  value: T;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
}

interface ThemedSelectProps<T extends string = string> {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: ThemedSelectOption<T>[];
  ariaLabel?: string;
  placeholder?: string;
  leftIcon?: ReactNode;
  variant?: 'pill' | 'field';
  size?: 'sm' | 'md';
  menuAlign?: 'left' | 'right';
  menuDirection?: 'down' | 'up';
  className?: string;
  buttonClassName?: string;
}

export function ThemedSelect<T extends string = string>({
  id,
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = 'Select an option',
  leftIcon,
  variant = 'field',
  size = 'md',
  menuAlign = 'left',
  menuDirection = 'down',
  className = '',
  buttonClassName = '',
}: ThemedSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => {
    if (!open) return;
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, selectedIndex]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open && highlightedIndex >= 0 && options[highlightedIndex]) {
        e.preventDefault();
        onChange(options[highlightedIndex].value);
        setOpen(false);
      }
    }
  };

  const radiusClass = variant === 'pill' ? 'rounded-full' : 'rounded-[10px]';
  const heightClass = size === 'sm' ? 'h-10' : 'h-11';
  const surfaceClass =
    variant === 'pill'
      ? open
        ? 'border-[#741FA2] bg-white ring-4 ring-[#741FA2]/12 dark:border-purple-400 dark:bg-[#1B1226] dark:ring-purple-500/20'
        : 'border-[#741FA2]/20 bg-white shadow-2xs hover:border-[#741FA2]/55 dark:border-purple-900/60 dark:bg-[#120B1A] dark:hover:border-purple-500/70'
      : open
        ? 'border-[#741FA2] bg-white ring-4 ring-[#741FA2]/12 dark:border-purple-400 dark:bg-[#1B1226] dark:ring-purple-500/20'
        : 'border-[#A2A2A2]/35 bg-[#FAFAFA] hover:border-[#741FA2]/55 hover:bg-white dark:border-purple-900/60 dark:bg-[#120B1A] dark:hover:border-purple-500/70';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`flex w-full items-center justify-between gap-2.5 border px-3.5 text-left text-sm font-medium text-[#181818] transition focus:outline-none cursor-pointer dark:text-slate-100 ${radiusClass} ${heightClass} ${surfaceClass} ${buttonClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {(leftIcon ?? selectedOption?.icon) && (
            <span className="flex shrink-0 items-center text-[#741FA2] dark:text-purple-300">
              {leftIcon ?? selectedOption?.icon}
            </span>
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-1.5">
          {selectedOption?.badge !== undefined && (
            <span className="rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[11px] font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
              {selectedOption.badge}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#741FA2] transition-transform duration-200 dark:text-purple-300 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`swd-hero-shadow absolute z-50 max-h-64 min-w-full overflow-y-auto rounded-[12px] border border-[#741FA2]/18 bg-white p-1.5 text-sm dark:border-purple-800/60 dark:bg-[#1B1226] ${
            menuDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
          } ${menuAlign === 'right' ? 'right-0' : 'left-0'}`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-[9px] px-3 py-2 text-left text-sm transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#741FA2]/12 font-semibold text-[#741FA2] dark:bg-purple-500/25 dark:text-purple-200'
                      : isHighlighted
                        ? 'bg-[#741FA2]/6 font-medium text-[#181818] dark:bg-purple-950/60 dark:text-white'
                        : 'font-medium text-[#181818] dark:text-slate-200'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {opt.icon && <span className="flex shrink-0 items-center">{opt.icon}</span>}
                    <span className="truncate">{opt.label}</span>
                  </span>

                  <span className="flex shrink-0 items-center gap-2">
                    {opt.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          isSelected
                            ? 'bg-[#741FA2] text-white'
                            : 'bg-slate-100 text-slate-500 dark:bg-purple-950/70 dark:text-slate-400'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-[#741FA2] dark:text-purple-300" />
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
