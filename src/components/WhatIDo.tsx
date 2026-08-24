import "./styles/WhatIDo.css";

const WhatIDo = () => {
  return (
    <div className="whatIDO">
      <div className="what-box">
        <h2 className="title">
          WHAT <span className="do-h2">I DO</span>
        </h2>
      </div>
      <div className="what-box">
        <div className="what-box-in">
          {/* Card 1: Full-Stack Development */}
          <div className="what-content">
            <div className="what-corner"></div>
            <div className="what-content-in">
              <h3>FULL-STACK DEVELOPMENT</h3>
              <h4>Description</h4>
              <p>
                Building end-to-end applications with modern frontend and backend technologies, integrating APIs, databases, authentication, and application logic into complete software products.
              </p>
              <h5>Skillset &amp; tools</h5>
              <div className="what-content-flex">
                <div className="what-tags">React</div>
                <div className="what-tags">TypeScript</div>
                <div className="what-tags">Node.js</div>
                <div className="what-tags">Python</div>
                <div className="what-tags">FastAPI</div>
                <div className="what-tags">PostgreSQL</div>
                <div className="what-tags">Firebase</div>
                <div className="what-tags">Supabase</div>
              </div>
            </div>
          </div>

          {/* Card 2: AI-Powered Applications */}
          <div className="what-content">
            <div className="what-corner"></div>
            <div className="what-content-in">
              <h3>AI-POWERED APPLICATIONS</h3>
              <h4>Description</h4>
              <p>
                Building applications that integrate AI-driven capabilities with real-world software, from intelligent analysis and prediction to systems designed to assist users and support complex workflows.
              </p>
              <h5>Skillset &amp; tools</h5>
              <div className="what-content-flex">
                <div className="what-tags">Python</div>
                <div className="what-tags">Machine Learning</div>
                <div className="what-tags">OpenAI API</div>
                <div className="what-tags">Predictive Analysis</div>
                <div className="what-tags">Anomaly Detection</div>
                <div className="what-tags">Prompt Engineering</div>
              </div>
            </div>
          </div>

          {/* Card 3: Software Development */}
          <div className="what-content">
            <div className="what-corner"></div>
            <div className="what-content-in">
              <h3>SOFTWARE DEVELOPMENT</h3>
              <h4>Description</h4>
              <p>
                Building a strong foundation in software development through problem-solving, data structures and algorithms, core computer science concepts, and system design, while learning how to write reliable and scalable software.
              </p>
              <h5>Skillset &amp; tools</h5>
              <div className="what-content-flex">
                <div className="what-tags">C++</div>
                <div className="what-tags">DSA</div>
                <div className="what-tags">OOP</div>
                <div className="what-tags">DBMS</div>
                <div className="what-tags">Operating Systems</div>
                <div className="what-tags">Computer Networks</div>
                <div className="what-tags">System Design</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatIDo;
