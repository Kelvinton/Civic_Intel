
import { useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "../../api/api.js";

function AdminPollForm({ onBack }) {
  const [question, setQuestion] = useState("");
  const [supportingText, setSupportingText] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [closingDate, setClosingDate] = useState("");
  const [allowGuestVotes, setAllowGuestVotes] = useState(true);
  const [requiresState, setRequiresState] = useState(false);
  const [allowOther, setAllowOther] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");

  const handleOptionChange = (index, value) => {
    setOptions((prev) =>
      prev.map((option, i) => (i === index ? value : option))
    );
  };

  const addOption = () => {
    setOptions((prev) => [...prev, ""]);
  };

  const removeOption = (index) => {
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setPublishError("");

    const trimmedOptions = options
        .map((option) => option.trim())
        .filter(Boolean);

    if (trimmedOptions.length < 2 || trimmedOptions.length > 10) {
        setPublishError("A poll must have between 2 and 10 options.");
        return;
    }

    if (closingDate && new Date(closingDate) <= new Date()) {
        setPublishError("The closing date must be in the future.");
        return;
    }

    const payload = {
        question: question.trim(),
        description: supportingText.trim(),
        options: trimmedOptions,
        allow_guest_votes: allowGuestVotes,
        requires_state: requiresState,
        allow_other: allowOther,
    };

    if (closingDate) {
        payload.closes_at = new Date(closingDate).toISOString();
    }

    try {
        setPublishing(true);

        await apiRequest("/polls", {
        method: "POST",
        body: JSON.stringify(payload),
        });

        onBack();
    } catch (error) {
        setPublishError(
        error.message || "Unable to publish poll. Please try again."
        );
    } finally {
        setPublishing(false);
    }
    };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0B3C5D]">
            Poll management
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage the opinion poll shown on the homepage. Only one poll is
            live at a time.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 rounded-full bg-[#1F7A3F] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#176333]"
        >
          <ArrowLeft size={16} />
          Back
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="mb-3 block text-sm font-semibold text-gray-600">
            Question
          </label>
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Enter your poll question"
            required
            className="w-full rounded-2xl border border-gray-300 bg-[#E8EDF0] px-5 py-4 text-sm text-gray-700 outline-none transition focus:border-[#1F7A3F]"
          />
        </div>

        <div>
          <label className="mb-3 block text-sm font-semibold text-gray-600">
            Supporting text
          </label>
          <input
            type="text"
            value={supportingText}
            onChange={(event) => setSupportingText(event.target.value)}
            placeholder="Add supporting information for your poll"
            className="w-full rounded-2xl border border-gray-300 bg-[#E8EDF0] px-5 py-4 text-sm text-gray-700 outline-none transition focus:border-[#1F7A3F]"
          />
        </div>

        <div>
          <label className="mb-3 block text-sm font-semibold text-gray-600">
            Options
          </label>

          <div className="space-y-3">
            {options.map((option, index) => (
              <div key={index} className="flex items-center gap-3">
                <input
                  type="text"
                  value={option}
                  onChange={(event) =>
                    handleOptionChange(index, event.target.value)
                  }
                  placeholder={`Poll option ${index + 1}`}
                  required
                  className="w-full rounded-2xl border border-gray-300 bg-[#E8EDF0] px-5 py-4 text-sm text-gray-700 outline-none transition focus:border-[#1F7A3F]"
                />

                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    aria-label={`Remove option ${index + 1}`}
                    className="text-red-500 transition hover:text-red-700"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addOption}
            className="mt-3 flex items-center gap-1 text-sm font-medium text-[#1F7A3F] hover:underline"
          >
            <Plus size={15} />
            Add New Option
          </button>
        </div>

        <div>
          <label className="mb-3 block text-sm font-semibold text-gray-600">
            Closing date
          </label>
          <input
            type="datetime-local"
            value={closingDate}
            onChange={(event) => setClosingDate(event.target.value)}
            className="w-full rounded-2xl border border-gray-300 bg-[#E8EDF0] px-5 py-4 text-sm text-gray-700 outline-none transition focus:border-[#1F7A3F]"
            />
        </div>

        <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-600">
                Voting settings
            </h3>

            <label className="flex items-center gap-3 text-sm text-gray-700">
                <input
                type="checkbox"
                checked={allowGuestVotes}
                onChange={(event) => setAllowGuestVotes(event.target.checked)}
                className="h-4 w-4 accent-[#1F7A3F]"
                />
                Allow guest voting
            </label>

            <label className="flex items-center gap-3 text-sm text-gray-700">
                <input
                type="checkbox"
                checked={requiresState}
                onChange={(event) => setRequiresState(event.target.checked)}
                className="h-4 w-4 accent-[#1F7A3F]"
                />
                Require voters to select their state
            </label>

            <label className="flex items-center gap-3 text-sm text-gray-700">
                <input
                type="checkbox"
                checked={allowOther}
                onChange={(event) => setAllowOther(event.target.checked)}
                className="h-4 w-4 accent-[#1F7A3F]"
                />
                Allow voters to submit an Other response
            </label>
        </div>

        {publishError && (
        <p className="text-sm text-red-600">
            {publishError}
        </p>
        )}

        <button
        type="submit"
        disabled={publishing}
        className="w-full rounded-full bg-[#1F7A3F] px-8 py-4 text-sm font-medium text-white transition hover:bg-[#176333] disabled:cursor-not-allowed disabled:opacity-60 sm:w-56"
        >
        {publishing ? "Publishing..." : "Publish Poll Now"}
        </button>
      </form>
    </div>
  );
}

export default AdminPollForm;
