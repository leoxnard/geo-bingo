/* === ROUTE SCENERY === */

export default function RouteScenery() {
    return (
        <div aria-hidden className="how-to-play-road">
            <div className="how-to-play-lane-dashes" />
            <div className="how-to-play-stop-line" />
            <div className="how-to-play-car-track">
                <svg viewBox="0 0 24 44" className="block w-full">
                    <path d="M1 7H5V16H1Z M19 7H23V16H19Z M1 30H5V39H1Z M19 30H23V39H19Z" fill="#292d30" />
                    <path d="M7 1H17Q21 2 21 8V35Q21 43 17 43H7Q3 43 3 35V8Q3 2 7 1Z" fill="#bc5545" />
                    <path d="M6 9Q12 11 18 9L17 14H7Z M7 26H17L19 33Q12 35 5 33Z" fill="#303d46" />
                    <rect x="7" y="16" width="10" height="8" rx="2" fill="#cf6955" />
                    <path d="M6 3H9V5H6Z M15 3H18V5H15Z" fill="#732f2b" />
                    <path d="M5 36L9 38V40L5 39Z M19 36L15 38V40L19 39Z" fill="var(--color-sign-white)" />
                </svg>
            </div>
        </div>
    );
}
