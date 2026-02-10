import React from 'react';
import './Example.css';

/**
 * Example component demonstrating the CSS to Tailwind codemod
 * 
 * After running the codemod:
 * - Convertible CSS classes will have Tailwind utilities added
 * - Non-convertible CSS will remain in the CSS file
 * - The className attributes will be updated automatically
 */

function Example() {
  const [isActive, setIsActive] = React.useState(false);

  return (
    <div className="container">
      <div className="card">
        <h1 className="title">Example Component</h1>
        
        <div className="flex-row">
          <button 
            className="button"
            onClick={() => setIsActive(!isActive)}
          >
            Click Me
          </button>
          
          {/* Template literal with dynamic class */}
          <span className={`title ${isActive ? 'active' : ''}`}>
            Status: {isActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        <div className="banner">
          Banner content
        </div>

        <div className="spacing-demo">
          This demonstrates spacing conversion
        </div>
      </div>
    </div>
  );
}

export default Example;
