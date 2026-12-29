
import { useEffect, useState } from "react";
import { apiRequest } from "../../api/api.js";
import { Plus } from "lucide-react";
import AdminPollForm from "./AdminPollForm.jsx";


function AdminPolls() {
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [poll, setPoll] = useState(null);
    const [pollLoading, setPollLoading] = useState(true);
    const [pollError, setPollError] = useState("");
    const [pollHistory, setPollHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(true);
    const [historyError, setHistoryError] = useState("");
    const [otherResponses, setOtherResponses] = useState([]);
    const [otherResponsesLoading, setOtherResponsesLoading] = useState(false);
    const [otherResponsesError, setOtherResponsesError] = useState("");
    const [showOtherResponses, setShowOtherResponses] = useState(false);
    const [selectedHistoryPoll, setSelectedHistoryPoll] = useState(null);
    const [historyResults, setHistoryResults] = useState(null);
    const [historyResultsLoading, setHistoryResultsLoading] = useState(false);
    const [historyResultsError, setHistoryResultsError] = useState("");

    const handleViewOtherResponses = async () => {
        setShowOtherResponses(true);
        setOtherResponsesLoading(true);
        setOtherResponsesError("");

        try {
            const data = await apiRequest(
            `/polls/${poll.id}/other-responses`
            );

            setOtherResponses(data.items || data.responses || []);
        } catch (error) {
            setOtherResponsesError(
            error.message || "Unable to load other responses."
            );
        } finally {
            setOtherResponsesLoading(false);
        }
    };

    const handleViewHistoryResults = async (pollId) => {
        
        setSelectedHistoryPoll(pollId);
        setHistoryResults(null);
        setHistoryResultsLoading(true);
        setHistoryResultsError("");

        try {
            const data = await apiRequest(`/polls/${pollId}/live`);
            setHistoryResults(data);
        } catch (error) {
            setHistoryResultsError(
            error.message || "Unable to load poll results."
            );
        } finally {
            setHistoryResultsLoading(false);
        }
    };

    const handleClosePoll = async () => {
    const confirmed = window.confirm(
        "Are you sure you want to close this poll?"
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/polls/${poll.id}/close`, {
        method: "POST",
        });

        const data = await apiRequest("/polls/current");
        setPoll(data);
    } catch (error) {
        setPollError(error.message || "Unable to close poll.");
    }
    };

    useEffect(() => {
        if (showCreateForm) return;

        const fetchCurrentPoll = async () => {
            setPollLoading(true);
            setPollError("");

            try {
            const data = await apiRequest("/polls/current");
            setPoll(data);
            } catch (error) {
            setPoll(null);
            setPollError(error.message || "Unable to load the current poll.");
            } finally {
            setPollLoading(false);
            }
        };

        const fetchPollHistory = async () => {
        setHistoryLoading(true);
        setHistoryError("");

        try {
            const data = await apiRequest("/polls?status=all&limit=100");
            setPollHistory(data.items || []);
        } catch (error) {
            setHistoryError(error.message || "Unable to load poll history.");
        } finally {
            setHistoryLoading(false);
        }
        };

        fetchCurrentPoll();
        fetchPollHistory();
    }, [showCreateForm]);

  
    return (
    <div className="space-y-6">
        
        {!showCreateForm && (
        <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h1 className="text-2xl font-bold text-[#0B3C5D] sm:text-3xl">
                    Polls management
                </h1>

            <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="flex w-fit items-center justify-center gap-2 rounded-full bg-[#1F7A3F] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#176333]"
            >
                <Plus size={16} />
                Add New Poll
            </button>
            </div>

            {pollLoading ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
                Loading current poll...
            </div>
            ) : pollError ? (
            <div className="rounded-xl border border-red-200 bg-white p-6 text-sm text-red-600">
                {pollError}
            </div>
            ) : !poll ? (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
                <h2 className="text-lg font-semibold text-[#0B3C5D]">
                No active poll
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                There is currently no open poll on the homepage.
                </p>
            </div>
            ) : (
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className="max-w-2xl wrap-break-word text-base font-bold text-gray-900 sm:text-lg">
                    {poll.question}
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                    {poll.live_on_homepage
                        ? "Live on Homepage"
                        : "Not live on Homepage"}
                    {poll.created_at &&
                        ` · Created ${new Date(
                        poll.created_at
                        ).toLocaleDateString()}`}
                    </p>
                </div>

                <span className="rounded-full bg-[#E8F3EC] px-5 py-2 text-xs font-semibold text-[#1F7A3F]">
                    {poll.status}
                </span>
                </div>

                <div className="mt-6 space-y-5">
                {poll.options?.map((option) => (
                    <div
                    key={option.id}
                    className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[240px_1fr_50px]"
                    >
                    <p className="text-sm text-gray-600">
                        {option.text}
                    </p>

                    <div className="h-2.5 overflow-hidden rounded-full bg-gray-300">
                        <div
                        className="h-full rounded-full bg-[#1F7A3F]"
                        style={{
                            width: `${option.percent ?? 0}%`,
                        }}
                        />
                    </div>

                    <p className="text-right text-sm font-bold text-gray-900">
                        {option.percent ?? 0}%
                    </p>
                    </div>
                ))}
                </div>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
                <button
                type="button"
                onClick={handleViewOtherResponses}
                className="w-full rounded-full border border-[#1F7A3F] px-5 py-3 text-sm font-semibold text-[#1F7A3F] transition hover:bg-[#E8F3EC] sm:w-auto"
                >
                View other responses
                </button>

                <button
                    type="button"
                    onClick={handleClosePoll}
                    className="w-full rounded-full border border-[#1F7A3F] px-5 py-3 text-sm font-semibold text-[#1F7A3F] transition hover:bg-[#E8F3EC] sm:w-auto"
                >
                    Close poll now
                </button>
                </div>
            </div>
            )}

            {showOtherResponses && (
                  <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <h3 className="text-lg font-bold text-[#0B3C5D]">
                        Other Responses
                      </h3>

                      <button
                        type="button"
                        onClick={() => setShowOtherResponses(false)}
                        className="rounded-full border border-gray-300 px-4 py-2 text-sm text-gray-600 transition hover:bg-gray-100"
                      >
                        Hide Responses
                      </button>
                    </div>

                    {otherResponsesLoading ? (
                      <p className="mt-4 text-sm text-gray-500">
                        Loading other responses...
                      </p>
                    ) : otherResponsesError ? (
                      <p className="mt-4 text-sm text-red-600">
                        {otherResponsesError}
                      </p>
                    ) : otherResponses.length === 0 ? (
                      <p className="mt-4 text-sm text-gray-500">
                        No other responses have been submitted.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-3">
                        {otherResponses.map((response, index) => (
                          <div
                            key={response.id || index}
                            className="rounded-lg border border-gray-200 p-4"
                          >
                            <div>
                                <p className="text-sm text-gray-700">
                                    {typeof response === "string"
                                    ? response
                                    : response.text ||
                                        response.response ||
                                        response.value ||
                                        "Response unavailable"}
                                </p>

                                {typeof response !== "string" && (
                                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                                    {response.source && (
                                        <span>
                                        {response.source === "guest" ? "Guest" : "Registered user"}
                                        </span>
                                    )}

                                    {response.state && <span>{response.state}</span>}

                                    {response.created_at && (
                                        <span>
                                        {new Date(response.created_at).toLocaleDateString()}
                                        </span>
                                    )}
                                    </div>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
            )}
        </>
        )}

        {!showCreateForm && (
          <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-[#0B3C5D]">
                Poll History
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                All polls previously created on CivicIntel.
              </p>
            </div>

            {historyLoading ? (
              <p className="text-sm text-gray-500">
                Loading poll history...
              </p>
            ) : historyError ? (
              <p className="text-sm text-red-600">
                {historyError}
              </p>
            ) : pollHistory.length === 0 ? (
              <p className="text-sm text-gray-500">
                No polls found.
              </p>
            ) : (
              <div className="space-y-4">
                {pollHistory.map((historyPoll) => (
                  <div
                    key={historyPoll.id}
                    className="min-w-0 rounded-lg border border-gray-200 p-3 sm:p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="wrap-break-word text-sm font-semibold text-gray-900 sm:text-base">
                          {historyPoll.question}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {historyPoll.created_at
                            ? new Date(
                                historyPoll.created_at
                              ).toLocaleDateString()
                            : "Date unavailable"}
                        </p>
                      </div>

                      <span
                        className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                          historyPoll.live_on_homepage
                            ? "bg-[#E8F3EC] text-[#1F7A3F]"
                            : historyPoll.status === "closed"
                            ? "bg-gray-100 text-gray-600"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {historyPoll.live_on_homepage
                          ? "Live on Homepage"
                          : historyPoll.status}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                      <span>
                        Total votes: {historyPoll.total_votes ?? 0}
                      </span>

                      <span>
                        Guest votes: {historyPoll.guest_total_votes ?? 0}
                      </span>
                    </div>

                    <button
                    onClick={() => handleViewHistoryResults(historyPoll.id)}
                    className="mt-3 text-sm font-medium text-[#0B3C5D] hover:underline"
                    >
                    View Results
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {selectedHistoryPoll && (
            <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-xl font-bold text-[#0B3C5D]">
                    Poll Results
                </h2>

                <button
                    type="button"
                    onClick={() => {
                    setSelectedHistoryPoll(null);
                    setHistoryResults(null);
                    setHistoryResultsError("");
                    }}
                    className="rounded-full border border-gray-300 px-4 py-2 text-sm text-gray-600 transition hover:bg-gray-100"
                >
                    Close Results
                </button>
                </div>

                {historyResultsLoading ? (
                <p className="mt-4 text-sm text-gray-500">
                    Loading poll results...
                </p>
                ) : historyResultsError ? (
                <p className="mt-4 text-sm text-red-600">
                    {historyResultsError}
                </p>
                ) : historyResults ? (
    <div className="mt-5">
        {(() => {
            const selectedPoll = pollHistory.find(
                (item) => item.id === selectedHistoryPoll
            );

            return (
                <>
                    <h3 className="text-lg font-semibold text-gray-900">
                        {selectedPoll?.question || "Poll results"}
                    </h3>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                        <div className="min-w-0 rounded-lg bg-gray-50 p-3 sm:p-4">
                            <p className="text-sm text-gray-500">
                                Total Votes
                            </p>
                            <p className="mt-1 text-2xl font-bold text-[#0B3C5D]">
                                {historyResults.total_votes ?? 0}
                            </p>
                        </div>

                        <div className="min-w-0 rounded-lg bg-gray-50 p-3 sm:p-4">
                            <p className="text-sm text-gray-500">
                                Guest Votes
                            </p>
                            <p className="mt-1 text-2xl font-bold text-[#1F7A3F]">
                                {historyResults.guest_total_votes ?? 0}
                            </p>
                        </div>

                        <div className="min-w-0 rounded-lg bg-gray-50 p-3 sm:p-4">
                            <p className="text-sm text-gray-500">
                                Poll Status
                            </p>
                            <p className="mt-1 text-2xl font-bold capitalize text-gray-900">
                                {historyResults.status}
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 space-y-5">
                        {historyResults.options?.map((option) => (
                            <div key={option.id}>
                                <div className="flex items-start justify-between gap-3">
                                    <p className="text-sm font-medium text-gray-700">
                                        {option.text}
                                    </p>

                                    <p className="shrink-0 whitespace-nowrap text-sm font-bold text-gray-900">
                                        {option.percent ?? 0}%
                                    </p>
                                </div>

                                <div className="mt-2 h-3 overflow-hidden rounded-full bg-gray-200">
                                    <div
                                        className="h-full rounded-full bg-[#1F7A3F] transition-all duration-500"
                                        style={{
                                            width: `${option.percent ?? 0}%`,
                                        }}
                                    />
                                </div>

                                <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-500">
                                    <span>
                                        {option.votes ?? 0} votes
                                    </span>

                                    <span>
                                        {option.guest_votes ?? 0} guest votes
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <p className="mt-6 text-xs text-gray-400">
                        Results generated:{" "}
                        {historyResults.generated_at
                            ? new Date(
                                  historyResults.generated_at
                              ).toLocaleString()
                            : "Unavailable"}
                    </p>
                </>
            );
        })()}
    </div>
) : null}
            </section>
        )}

        {showCreateForm && (
        <AdminPollForm
            onBack={() => setShowCreateForm(false)}
        />
        )}
    </div>
    );

}

export default AdminPolls;
