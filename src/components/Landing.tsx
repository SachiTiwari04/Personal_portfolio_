import "./styles/Landing.css";

const Landing = () => {
  return (
    <div className="landing-section" id="landingDiv">
      <div className="landing-container">
        <div className="landing-intro">
          <h2>HEY THERE!! I AM</h2>
          <h1>
            SACHI
            <br />
            <span>TIWARI</span>
          </h1>
        </div>
        <div className="landing-info">
          <h3>ASPIRING</h3>
          <h2 className="landing-info-h2">
            <div className="landing-h2-1">SOFTWARE</div>
            <div className="landing-h2-2">DEVELOPMENT</div>
            <div className="landing-h2-3">ENGINEER</div>
          </h2>
        </div>
      </div>
    </div>
  );
};

export default Landing;

