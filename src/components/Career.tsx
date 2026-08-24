import "./styles/Career.css";

const Career = () => {
  return (
    <div className="career-section section-container">
      <div className="career-container">
        <h2>
          My career <span>&</span>
          <br /> experience
        </h2>
        <div className="career-info">
          <div className="career-timeline">
            <div className="career-dot"></div>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Def-Space Summer Intern</h4>
                <h5>Bharat Space Education Research Centre (BSERC)</h5>
              </div>
              <h3>2026</h3>
            </div>
            <div className="career-description">
              <p className="career-period">June 2026 – August 2026</p>
              <p>
                Worked as a Def-Space Summer Intern under the Defence-Space Mission 2047 initiative. Developed an AI-powered mission operations platform for satellite health monitoring, mission simulation, anomaly detection, recovery planning, what-if analysis, and operator decision support.
              </p>
              <p>
                The internship also involved technical training across Generative AI, Space &amp; Defence Cyber Security, Autonomous Systems, Aircraft &amp; Rocketry Design, Advanced Drone Technology, Robotics, and AI-based Military Intelligence.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Career;
