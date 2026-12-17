"use client";

import { forwardRef, useState } from "react";
import { OTP_LENGTH, sanitizeOtpInput } from "@/lib/auth/otp";

export interface EmailCodeFieldProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * Satu input native penuh di atas 8 kotak visual 4-4 agar ketik, backspace,
 * paste, autofill one-time-code, dan angka nol di depan tetap bekerja utuh.
 */
export const EmailCodeField = forwardRef<HTMLInputElement, EmailCodeFieldProps>(
  function EmailCodeField(
    { id = "otp-code", value, onChange, disabled = false, invalid = false, describedBy },
    ref,
  ) {
    const [focused, setFocused] = useState(false);
    const [selectionStart, setSelectionStart] = useState(value.length);
    const [selectionEnd, setSelectionEnd] = useState(value.length);

    const activeIndex = Math.min(selectionStart, value.length, OTP_LENGTH - 1);

    function syncSelection(target: HTMLInputElement) {
      setSelectionStart(target.selectionStart ?? target.value.length);
      setSelectionEnd(target.selectionEnd ?? target.value.length);
    }

    function renderCell(index: number) {
      const char = value[index] ?? "";
      const isFilled = char.length > 0;
      const isActive = focused && !disabled && index === activeIndex;
      const isSelected =
        focused && !disabled && index >= selectionStart && index < selectionEnd;

      const stateClass = invalid
        ? "border-[#b83b18] bg-[#fef2f2] text-[#991b1b]"
        : isActive
          ? "border-[#1e7047] bg-[#f0fdf4] ring-2 ring-[#1e7047]/20"
          : isSelected
            ? "border-[#1e7047] bg-[#dcfce7]"
            : isFilled
              ? "border-[#2a1a0f]/30 bg-white"
              : "border-[#2a1a0f]/15 bg-[#fff6e3]/60";

      return (
        <div
          key={index}
          data-testid={`otp-cell-${index}`}
          className={`relative flex h-12 min-w-0 items-center justify-center rounded-xl border text-lg font-bold tabular-nums transition-colors sm:h-14 sm:text-xl ${stateClass}`}
        >
          <span>{char}</span>
          {isActive && !isFilled ? (
            <span
              className="h-5 w-0.5 rounded-full bg-[#1e7047]"
              aria-hidden="true"
            />
          ) : null}
        </div>
      );
    }

    return (
      <div
        className={`relative w-full ${disabled ? "opacity-60" : ""}`}
        data-testid="otp-field-root"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none grid w-full grid-cols-[repeat(4,minmax(0,1fr))_auto_repeat(4,minmax(0,1fr))] items-center gap-1 sm:gap-1.5"
        >
          {[0, 1, 2, 3].map(renderCell)}
          <div className="flex w-2.5 items-center justify-center sm:w-3.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2a1a0f]/30" />
          </div>
          {[4, 5, 6, 7].map(renderCell)}
        </div>

        <input
          ref={ref}
          id={id}
          name="otp"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={OTP_LENGTH}
          disabled={disabled}
          value={value}
          aria-label={`Kode verifikasi ${OTP_LENGTH} angka dari email`}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onChange={(event) => {
            const sanitized = sanitizeOtpInput(event.target.value);
            onChange(sanitized);
            setSelectionStart(sanitized.length);
            setSelectionEnd(sanitized.length);
          }}
          onFocus={(event) => {
            setFocused(true);
            syncSelection(event.currentTarget);
          }}
          onBlur={() => setFocused(false)}
          onSelect={(event) => syncSelection(event.currentTarget)}
          onKeyUp={(event) => syncSelection(event.currentTarget)}
          className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
        />
      </div>
    );
  },
);
