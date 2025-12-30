import { query } from '../config/database.js';

// Get public landing page statistics (no authentication required)
export const getLandingPageStats = async (req, res) => {
  try {
    // Get active hackathons count (published or ongoing)
    const activeHackathonsResult = await query(
      `SELECT COUNT(*) as count 
       FROM hackathons 
       WHERE status IN ('published', 'ongoing')`
    );

    // Get total developers count (only participants/developers, not organizers/sponsors/judges/etc.)
    const totalUsersResult = await query(
      `SELECT COUNT(*) as count 
       FROM users 
       WHERE role = 'participant'`
    );

    // Get total projects count
    const totalProjectsResult = await query(
      `SELECT COUNT(*) as count 
       FROM projects 
       WHERE withdrawn = false`
    );

    // Get active teams count (teams in active hackathons with at least one member)
    const activeTeamsResult = await query(
      `SELECT COUNT(DISTINCT t.id) as count
       FROM teams t
       JOIN hackathons h ON t.hackathon_id = h.id
       JOIN team_members tm ON t.id = tm.team_id
       WHERE h.status IN ('published', 'ongoing')`
    );

    res.json({
      activeHackathons: parseInt(activeHackathonsResult.rows[0].count),
      totalDevelopers: parseInt(totalUsersResult.rows[0].count),
      totalProjects: parseInt(totalProjectsResult.rows[0].count),
      activeTeams: parseInt(activeTeamsResult.rows[0].count)
    });
  } catch (error) {
    console.error('Get landing page stats error:', error);
    res.status(500).json({
      message: 'Internal server error fetching landing page statistics'
    });
  }
};

