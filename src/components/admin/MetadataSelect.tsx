'use client';
import { useState, useRef } from 'react';

export default function MetadataSelect({
	value,
	options,
	placeholder,
	onChange
}: {
	value: string;
	options: string[];
	placeholder?: string;
	onChange: (value: string) => void;
}) {
	const [open, setOpen] = useState(false);
	const inputEl = useRef<HTMLInputElement>(null);

	const filtered =
		value.trim() === '' ? options : options.filter((o) => o.toLowerCase().includes(value.toLowerCase()));

	function select(opt: string) {
		onChange(opt);
		setOpen(false);
	}

	function handleFocus() {
		setOpen(true);
	}

	function handleBlur() {
		// Delay to allow click on dropdown item
		setTimeout(() => {
			setOpen(false);
		}, 150);
	}

	function handleKeydown(e: React.KeyboardEvent) {
		if (e.key === 'Escape') {
			setOpen(false);
			inputEl.current?.blur();
		}
	}

	return (
		<div className="relative">
			<input
				ref={inputEl}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				onFocus={handleFocus}
				onBlur={handleBlur}
				onKeyDown={handleKeydown}
				autoComplete="off"
				className="w-full px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent placeholder:text-text-muted/40"
			/>

			{open && filtered.length > 0 ? (
				<div className="absolute z-50 left-0 right-0 mt-1 max-h-[200px] overflow-y-auto bg-surface border border-border rounded-md shadow-xl [scrollbar-width:thin]">
					{filtered.map((opt) => {
						return (
							<button
								key={opt}
								type="button"
								onMouseDown={(e) => {
									e.preventDefault();
									select(opt);
								}}
								className={`w-full text-left px-3 py-2 text-sm hover:bg-surface-hover transition-colors ${opt === value ? 'bg-surface-hover text-text' : 'text-text'}`}
							>
								{opt}
							</button>
						);
					})}
				</div>
			) : null}
		</div>
	);
}
