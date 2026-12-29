
import { useParams } from "react-router-dom";
import OpinionPoll from "../components/home/OpinionPoll.jsx";

function PollPage() {
  const { pollId } = useParams();

  return (
    <div className="pt-19">
        <OpinionPoll pollId={pollId} />
    </div>
    );
}

export default PollPage;
