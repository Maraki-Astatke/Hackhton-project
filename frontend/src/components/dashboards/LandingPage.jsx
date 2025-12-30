// src/components/dashboards/LandingPage.jsx
import { Link } from 'react-router-dom';
import AdvertisementSidebar from '../common/AdvertisementSidebar';
import React, { useState, useEffect } from 'react';
import { publicStatsAPI } from '../../services/api.js';

export default function LandingPage() {
  const [stats, setStats] = useState({
    activeHackathons: 0,
    totalDevelopers: 0,
    totalProjects: 0,
    activeTeams: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await publicStatsAPI.getLandingPageStats();
        setStats(response.data);
      } catch (error) {
        console.error('Failed to fetch landing page stats:', error);
        // Keep default values on error
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Format number with + for large numbers
  const formatStat = (num) => {
    if (num === 0) return '0';
    if (num >= 1000) {
      const thousands = num / 1000;
      // If it's a whole number, don't show decimals
      if (thousands % 1 === 0) {
        return `${thousands}k+`;
      }
      return `${thousands.toFixed(1)}k+`;
    }
    return `${num}+`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 dark:from-gray-900 dark:to-gray-800 py-12 font-inter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Hero Section */}
        <div className="text-center py-16 lg:py-24">
          <div className="inline-flex items-center gap-2 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 border border-[#0999B3]/20 dark:border-[#0999B3]/40 rounded-full px-4 py-2 mb-6">
            <div className="w-2 h-2 bg-[#0999B3] rounded-full animate-pulse"></div>
            <span className="text-[#0999B3] dark:text-[#0999B3] text-sm font-medium">
              Join {loading ? '...' : formatStat(stats.totalDevelopers)} developers building the future
            </span>
          </div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-gray-900 dark:text-white mb-6 leading-tight font-atrievica">
            Build. Collaborate.{' '}
            <span className="bg-gradient-to-r from-[#0999B3] to-[#087692] bg-clip-text text-transparent">
              Innovate.
            </span>
          </h1>
          
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-10 max-w-3xl mx-auto leading-relaxed">
            Join the ultimate platform for hackathon enthusiasts. Connect with talented developers, 
            build groundbreaking projects, and launch your ideas into reality.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link 
              to="/register"
              className="group bg-[#0999B3] text-white px-10 py-5 rounded-2xl hover:bg-[#087692] font-bold text-lg shadow-lg shadow-[#0999B3]/25 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-[#0999B3]/30 flex items-center gap-3"
            >
              <span>Get Started Free</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
            
            <Link 
              to="/login"
              className="group bg-white dark:bg-gray-800 text-[#0999B3] border-2 border-[#0999B3]/20 dark:border-[#0999B3]/40 px-10 py-5 rounded-2xl hover:bg-[#0999B3]/5 dark:hover:bg-[#0999B3]/10 hover:border-[#0999B3]/40 font-bold text-lg transition-all duration-300 hover:scale-105 flex items-center gap-3"
            >
              <span>Sign In</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          <div className="group bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-lg dark:shadow-gray-900/50 hover:shadow-2xl dark:hover:shadow-gray-900/70 transition-all duration-300 hover:-translate-y-2 border border-gray-100 dark:border-gray-700">
            <div className="w-20 h-20 bg-gradient-to-br from-[#0999B3] to-[#087692] rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
              <span className="text-3xl text-white">🏆</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 font-atrievica">Join Hackathons</h3>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Discover and participate in curated hackathons. From beginner-friendly events to expert challenges, 
              find the perfect opportunity to showcase your skills.
            </p>
            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">48h Events</span>
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">Live Judging</span>
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">Real Prizes</span>
              </div>
            </div>
          </div>

          <div className="group bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-lg dark:shadow-gray-900/50 hover:shadow-2xl dark:hover:shadow-gray-900/70 transition-all duration-300 hover:-translate-y-2 border border-gray-100 dark:border-gray-700">
            <div className="w-20 h-20 bg-gradient-to-br from-[#0999B3] to-[#087692] rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
              <span className="text-3xl text-white">👥</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 font-atrievica">Build Teams</h3>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Connect with developers, designers, and innovators worldwide. Our smart matching system 
              helps you find the perfect teammates for your next project.
            </p>
            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">Smart Matching</span>
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">Skill-based</span>
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">Global Network</span>
              </div>
            </div>
          </div>

          <div className="group bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-lg dark:shadow-gray-900/50 hover:shadow-2xl dark:hover:shadow-gray-900/70 transition-all duration-300 hover:-translate-y-2 border border-gray-100 dark:border-gray-700">
            <div className="w-20 h-20 bg-gradient-to-br from-[#0999B3] to-[#087692] rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
              <span className="text-3xl text-white">💻</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 font-atrievica">Create Projects</h3>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Turn your ideas into reality with powerful collaboration tools. Get feedback from experts, 
              showcase your work, and build your developer portfolio.
            </p>
            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">Git Integration</span>
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">Live Demos</span>
                <span className="px-3 py-1 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 text-[#0999B3] dark:text-[#0999B3] rounded-full text-sm font-medium">Portfolio</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="bg-gradient-to-r from-[#0999B3] to-[#087692] rounded-3xl p-12 shadow-2xl mb-20 text-white">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div className="group">
              <div className="text-4xl md:text-5xl font-bold mb-3 group-hover:scale-110 transition-transform duration-300 font-atrievica">
                {loading ? '...' : formatStat(stats.activeHackathons)}
              </div>
              <div className="text-blue-100 font-medium">Active Hackathons</div>
              <div className="text-blue-200 text-sm mt-2">Join anytime</div>
            </div>
            <div className="group">
              <div className="text-4xl md:text-5xl font-bold mb-3 group-hover:scale-110 transition-transform duration-300 font-atrievica">
                {loading ? '...' : formatStat(stats.totalDevelopers)}
              </div>
              <div className="text-blue-100 font-medium">Developers</div>
              <div className="text-blue-200 text-sm mt-2">Global community</div>
            </div>
            <div className="group">
              <div className="text-4xl md:text-5xl font-bold mb-3 group-hover:scale-110 transition-transform duration-300 font-atrievica">
                {loading ? '...' : formatStat(stats.totalProjects)}
              </div>
              <div className="text-blue-100 font-medium">Projects Built</div>
              <div className="text-blue-200 text-sm mt-2">Real impact</div>
            </div>
            <div className="group">
              <div className="text-4xl md:text-5xl font-bold mb-3 group-hover:scale-110 transition-transform duration-300 font-atrievica">
                {loading ? '...' : formatStat(stats.activeTeams)}
              </div>
              <div className="text-blue-100 font-medium">Active Teams</div>
              <div className="text-blue-200 text-sm mt-2">Collaborating now</div>
            </div>
          </div>
          
          {/* Progress bar for visual appeal */}
          <div className="mt-10 w-full bg-[#0999B3]/50 rounded-full h-2">
            <div className="bg-white/80 h-2 rounded-full w-3/4 animate-pulse"></div>
          </div>
        </div>

        {/* About Section */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-12 shadow-lg dark:shadow-gray-900/50 border border-gray-100 dark:border-gray-700 mb-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-6 font-atrievica">
                Why Choose Devsheper?
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-8 text-lg leading-relaxed">
                We're revolutionizing the hackathon experience by providing a seamless platform that 
                connects developers, fosters collaboration, and turns innovative ideas into reality.
              </p>
              
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-[#0999B3]/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-[#0999B3] rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Smart Team Matching</h4>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">AI-powered matching based on skills, interests, and project goals</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-[#0999B3] rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Real-time Collaboration</h4>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">Built-in tools for code sharing, video calls, and project management</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-[#0999B3] rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Expert Mentorship</h4>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">Access to industry experts and experienced mentors</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="relative">
              <div className="bg-gradient-to-br from-[#0999B3] to-[#087692] rounded-2xl p-8 text-white">
                <div className="text-center">
                  <div className="text-6xl mb-4">🚀</div>
                  <h3 className="text-2xl font-bold mb-4 font-atrievica">Start Your Journey Today</h3>
                  <p className="text-blue-100 mb-6">
                    Join thousands of developers who have already transformed their ideas into successful projects
                  </p>
                  <Link 
                    to="/register"
                    className="inline-block bg-white text-[#0999B3] px-6 py-3 rounded-xl font-semibold hover:bg-gray-100 transition-colors"
                  >
                    Join Now
                  </Link>
                </div>
              </div>
              
              {/* Floating elements */}
              <div className="absolute -top-4 -right-4 w-8 h-8 bg-[#0999B3]/20 rounded-full animate-pulse"></div>
              <div className="absolute -bottom-4 -left-4 w-6 h-6 bg-[#0999B3]/30 rounded-full animate-bounce"></div>
            </div>
          </div>
        </div>

        {/* Testimonials Section */}
        <div className="mb-20">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 dark:text-white mb-12 font-atrievica">
            What Developers Say
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg dark:shadow-gray-900/50 border border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-[#0999B3] to-[#087692] rounded-full flex items-center justify-center text-white font-bold">
                  AS
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">Alex Smith</h4>
                  <p className="text-[#0999B3] text-sm">Full Stack Developer</p>
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 italic">
                "Devsheper helped me find an amazing team for my first hackathon. We built a project that got us noticed by recruiters!"
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg dark:shadow-gray-900/50 border border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-[#0999B3] to-[#087692] rounded-full flex items-center justify-center text-white font-bold">
                  MJ
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">Maria Johnson</h4>
                  <p className="text-[#0999B3] text-sm">UI/UX Designer</p>
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 italic">
                "The collaboration tools are incredible! Our team worked seamlessly across different time zones."
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg dark:shadow-gray-900/50 border border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-[#0999B3] to-[#087692] rounded-full flex items-center justify-center text-white font-bold">
                  DK
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">David Kim</h4>
                  <p className="text-[#0999B3] text-sm">Backend Engineer</p>
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 italic">
                "Won my first hackathon using Devsheper! The platform made team coordination effortless."
              </p>
            </div>
          </div>
        </div>

        {/* Sponsor Advertisements Section */}
        <div className="mb-20">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 dark:text-white mb-12 font-atrievica">
            Our Sponsors
          </h2>
          <div className="max-w-4xl mx-auto">
            <AdvertisementSidebar limit={6} />
          </div>
        </div>

        {/* Final CTA */}
        <div className="text-center bg-white dark:bg-gray-800 rounded-3xl p-12 shadow-lg dark:shadow-gray-900/50 border border-gray-100 dark:border-gray-700 mb-20">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-6 font-atrievica">
            Ready to Launch Your Next Big Idea?
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-10 max-w-2xl mx-auto text-lg leading-relaxed">
            Join thousands of developers who are already building the future. 
            Your next breakthrough project is just a click away.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link 
              to="/register"
              className="bg-[#0999B3] text-white px-12 py-4 rounded-2xl hover:bg-[#087692] font-bold text-lg shadow-lg shadow-[#0999B3]/25 transition-all duration-300 hover:scale-105 hover:shadow-xl"
            >
              Create Your Account
            </Link>
            
            <Link 
              to="/hackathons"
              className="group text-[#0999B3] hover:text-[#087692] font-semibold flex items-center gap-2 transition-all duration-300"
            >
              Browse Hackathons
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>

        {/* Footer */}
        <footer className="border-t border-gray-200 dark:border-gray-700 pt-8 sm:pt-12 md:pt-16 pb-8 sm:pb-10 md:pb-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row lg:flex-row items-start justify-between lg:justify-around xl:justify-between gap-8 sm:gap-10 md:gap-12 lg:gap-8 xl:gap-12 mb-8 sm:mb-10 md:mb-12">
              {/* Devsheper Section */}
              <div className="text-center sm:text-left flex-1 lg:flex-none lg:w-auto lg:max-w-xs">
                <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4 font-atrievica">Devsheper</h3>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 mb-4 sm:mb-6 leading-relaxed max-w-sm mx-auto sm:mx-0">
                  The ultimate platform for hackathon enthusiasts to connect, collaborate, and create.
                </p>
                <div className="flex justify-center sm:justify-start gap-3 sm:gap-4">
                  <a href="#" className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center text-[#0999B3] hover:bg-[#0999B3] hover:text-white dark:hover:bg-[#0999B3] transition-all duration-300 hover:scale-110 shadow-sm hover:shadow-md">
                    <span className="text-lg sm:text-xl">🐦</span>
                  </a>
                  <a href="#" className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center text-[#0999B3] hover:bg-[#0999B3] hover:text-white dark:hover:bg-[#0999B3] transition-all duration-300 hover:scale-110 shadow-sm hover:shadow-md">
                    <span className="text-lg sm:text-xl">📘</span>
                  </a>
                  <a href="#" className="w-10 h-10 sm:w-12 sm:h-12 bg-[#0999B3]/10 dark:bg-[#0999B3]/20 rounded-full flex items-center justify-center text-[#0999B3] hover:bg-[#0999B3] hover:text-white dark:hover:bg-[#0999B3] transition-all duration-300 hover:scale-110 shadow-sm hover:shadow-md">
                    <span className="text-lg sm:text-xl">💼</span>
                  </a>
                </div>
              </div>
              
              {/* Platform Section - Centered on small, left-aligned on large */}
              <div className="text-center sm:text-left flex-1 lg:flex-none lg:w-auto lg:flex lg:flex-col lg:items-start lg:-ml-8 xl:-ml-12">
                <h4 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-4 sm:mb-6">Platform</h4>
                <ul className="space-y-2 sm:space-y-3 max-w-xs mx-auto sm:mx-0">
                  <li>
                    <Link to="/hackathons" className="text-sm sm:text-base text-gray-600 dark:text-gray-300 hover:text-[#0999B3] dark:hover:text-[#0bb8d4] transition-colors duration-300 inline-block hover:translate-x-1 sm:hover:translate-x-0">
                      Hackathons
                    </Link>
                  </li>
                  <li>
                    <Link to="/teams" className="text-sm sm:text-base text-gray-600 dark:text-gray-300 hover:text-[#0999B3] dark:hover:text-[#0bb8d4] transition-colors duration-300 inline-block hover:translate-x-1 sm:hover:translate-x-0">
                      Teams
                    </Link>
                  </li>
                  <li>
                    <Link to="/projects" className="text-sm sm:text-base text-gray-600 dark:text-gray-300 hover:text-[#0999B3] dark:hover:text-[#0bb8d4] transition-colors duration-300 inline-block hover:translate-x-1 sm:hover:translate-x-0">
                      Projects
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Stay Updated Section */}
              <div className="text-center sm:text-left flex-1 lg:flex-none lg:w-auto lg:max-w-xs">
                <h4 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4 md:mb-6">Stay Updated</h4>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 mb-3 sm:mb-4 leading-relaxed max-w-md mx-auto sm:mx-0">
                  Get notified about new hackathons, events, and platform updates.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto sm:mx-0">
                  <input
                    type="email"
                    placeholder="Enter your email"
                    className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0999B3] focus:border-transparent text-sm w-full"
                  />
                  <button className="px-4 sm:px-6 py-2 sm:py-2.5 bg-[#0999B3] hover:bg-[#087692] text-white rounded-lg font-semibold transition-colors duration-300 text-xs sm:text-sm whitespace-nowrap w-full sm:w-auto">
                    Subscribe
                  </button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 sm:mt-3">
                  We respect your privacy. Unsubscribe anytime.
                </p>
              </div>
            </div>
            
            {/* Copyright */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-6 sm:pt-8 text-center">
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 px-4">
                © 2024 Devsheper. All rights reserved. Built with ❤️ for developers.
              </p>
            </div>
          </div>
        </footer>

        {/* Floating elements for visual interest */}
        <div className="fixed top-1/4 left-10 w-4 h-4 bg-[#0999B3]/20 rounded-full opacity-20 animate-pulse"></div>
        <div className="fixed top-1/3 right-20 w-6 h-6 bg-[#0999B3]/30 rounded-full opacity-30 animate-bounce"></div>
        <div className="fixed bottom-1/4 left-20 w-3 h-3 bg-[#0999B3]/40 rounded-full opacity-40 animate-pulse delay-1000"></div>
      </div>
    </div>
  );
}