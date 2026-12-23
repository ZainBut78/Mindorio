/** One list to choose from, with its name in front. */
export function Choice<Value extends string>({
  name,
  value,
  values,
  names,
  onChoose,
}: {
  name: string;
  value: Value;
  values: readonly Value[];
  names: Record<Value, string>;
  onChoose: (value: Value) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      {name}
      <select
        value={value}
        onChange={(event) => {
          const chosen = values.find((one) => one === event.target.value);
          if (chosen) onChoose(chosen);
        }}
        className="min-h-[2.75rem] rounded-md border border-border-strong bg-surface px-2 font-semibold text-text"
      >
        {values.map((one) => (
          <option key={one} value={one}>
            {names[one]}
          </option>
        ))}
      </select>
    </label>
  );
}
