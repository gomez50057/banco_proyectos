'use client';

// Archivo: src/pages/FrontPage/MainContent.js
import React from 'react';
// import dynamic from 'next/dynamic';
import Hero from './Hero';
import About from './About';
import HowItWorks from './HowItWorks';

// const InteractiveMap = dynamic(() => import('./mapa/InteractiveMap'), {
//     ssr: false,
// });

const MainContent = () => {
    return (
        <div>
            <Hero />
            <About />
            <HowItWorks />
            {/* <InteractiveMap /> */}
        </div>
    );
};

export default MainContent;
