import Icon from '../common/Icon'

export default function FormFooter({ note, notice, saveLabel = 'Save Changes', canSave, canCancel, onCancel }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-line bg-bg px-5 py-4">
      <p role="status" className={`m-0 text-xs ${notice ? 'font-semibold text-pos' : 'text-muted'}`}>
        {notice ? (
          <span className="inline-flex items-center gap-1.5">
            <Icon name="check" size={14} strokeWidth={2.5} />
            {notice}
          </span>
        ) : (
          note
        )}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={!canCancel}
          className="h-11 cursor-pointer rounded-lg border border-line bg-panel px-5 text-sm font-semibold text-ink hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!canSave}
          className="h-11 cursor-pointer rounded-lg bg-accent px-5 text-sm font-semibold text-bg hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saveLabel}
        </button>
      </div>
    </div>
  )
}
