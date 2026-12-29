
import { useLocation } from "react-router-dom";
import Hero from "../components/home/Hero.jsx";
import NationalSnapshot from "../components/home/NationalSnapshot.jsx";
import Categories from "../components/home/Categories.jsx";
import CompareStates from "../components/home/CompareStates.jsx";
import StateSpotlight from "../components/home/StateSpotlight.jsx"
import LatestReports from "../components/home/LatestReports.jsx";
import OpinionPoll from "../components/home/OpinionPoll.jsx";

function Home() {
    const location = useLocation();
    return(
        <>
            <Hero />
            <NationalSnapshot />
            <Categories />
            <CompareStates
            key={location.key}
            notificationIndicator={location.state?.notificationIndicator}
            scrollToCompare={location.state?.scrollToCompare}
            />
            <StateSpotlight />
            <LatestReports />
            <OpinionPoll />
        
        </>
    )
}

export default Home