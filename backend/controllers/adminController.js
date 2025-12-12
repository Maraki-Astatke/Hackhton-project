import { query } from '../config/database.js';

// Get all pending organizer requests
export const getPendingOrganizers = async (req, res) => {
  try {
    const result = await query(
      `SELECT 
        id,
        email,
        username,
        role,
        profile_picture_url,
        created_at,
        is_approved,
        rejection_reason,
        rejection_date
      FROM users
      WHERE role = 'organizer' 
      AND is_approved = false
      ORDER BY created_at DESC`
    );

    res.json({
      organizers: result.rows
    });
  } catch (error) {
    console.error('Get pending organizers error:', error);
    res.status(500).json({
      message: 'Internal server error fetching pending organizers'
    });
  }
};

// Get all organizers (pending and approved)
export const getAllOrganizers = async (req, res) => {
  try {
    const { status } = req.query; // 'pending', 'approved', or 'all'
    
    let queryText = `SELECT 
      id,
      email,
      username,
      role,
      profile_picture_url,
      created_at,
      is_approved,
      approved_at,
      approved_by,
      rejection_reason,
      rejection_date,
      rejected_by
    FROM users
    WHERE role = 'organizer'`;
    
    const params = [];
    
    if (status === 'pending') {
      queryText += ' AND is_approved = false';
    } else if (status === 'approved') {
      queryText += ' AND is_approved = true';
    }
    
    queryText += ' ORDER BY created_at DESC';
    
    const result = await query(queryText, params);

    res.json({
      organizers: result.rows
    });
  } catch (error) {
    console.error('Get all organizers error:', error);
    res.status(500).json({
      message: 'Internal server error fetching organizers'
    });
  }
};

// Approve organizer account
export const approveOrganizer = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user.id;

    // Check if organizer exists
    const organizerCheck = await query(
      'SELECT id, email, username, role, is_approved FROM users WHERE id = $1 AND role = $2',
      [id, 'organizer']
    );

    if (organizerCheck.rows.length === 0) {
      return res.status(404).json({
        message: 'Organizer not found'
      });
    }

    const organizer = organizerCheck.rows[0];

    if (organizer.is_approved) {
      return res.status(400).json({
        message: 'Organizer is already approved'
      });
    }

    // Approve the organizer
    const result = await query(
      `UPDATE users 
       SET is_approved = true, 
           approved_at = NOW(), 
           approved_by = $1,
           rejection_reason = NULL,
           rejection_date = NULL,
           rejected_by = NULL
       WHERE id = $2
       RETURNING id, email, username, role, is_approved, approved_at, approved_by`,
      [adminId, id]
    );

    res.json({
      message: 'Organizer approved successfully',
      organizer: result.rows[0]
    });
  } catch (error) {
    console.error('Approve organizer error:', error);
    res.status(500).json({
      message: 'Internal server error approving organizer'
    });
  }
};

// Reject organizer account
export const rejectOrganizer = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user.id;

    // Check if organizer exists
    const organizerCheck = await query(
      'SELECT id, email, username, role, is_approved FROM users WHERE id = $1 AND role = $2',
      [id, 'organizer']
    );

    if (organizerCheck.rows.length === 0) {
      return res.status(404).json({
        message: 'Organizer not found'
      });
    }

    const organizer = organizerCheck.rows[0];

    if (organizer.is_approved === false && organizer.rejection_date) {
      return res.status(400).json({
        message: 'Organizer is already rejected'
      });
    }

    // Reject the organizer
    const result = await query(
      `UPDATE users 
       SET is_approved = false, 
           rejection_date = NOW(), 
           rejected_by = $1,
           rejection_reason = $2
       WHERE id = $3
       RETURNING id, email, username, role, is_approved, rejection_reason, rejection_date, rejected_by`,
      [adminId, reason || null, id]
    );

    res.json({
      message: 'Organizer rejected successfully',
      organizer: result.rows[0]
    });
  } catch (error) {
    console.error('Reject organizer error:', error);
    res.status(500).json({
      message: 'Internal server error rejecting organizer'
    });
  }
};

// Get system statistics
export const getSystemStats = async (req, res) => {
  try {
    // Get user counts by role
    const userStats = await query(
      `SELECT 
        role,
        COUNT(*) as count,
        COUNT(CASE WHEN is_approved = true THEN 1 END) as approved_count,
        COUNT(CASE WHEN is_approved = false THEN 1 END) as pending_count
      FROM users
      GROUP BY role`
    );

    // Get pending organizers count
    const pendingOrganizers = await query(
      `SELECT COUNT(*) as count 
       FROM users 
       WHERE role = 'organizer' AND is_approved = false`
    );

    // Get total hackathons
    const hackathonsCount = await query(
      'SELECT COUNT(*) as count FROM hackathons'
    );

    // Get total teams
    const teamsCount = await query(
      'SELECT COUNT(*) as count FROM teams'
    );

    // Get total projects
    const projectsCount = await query(
      'SELECT COUNT(*) as count FROM projects'
    );

    res.json({
      stats: {
        users: userStats.rows,
        pendingOrganizers: parseInt(pendingOrganizers.rows[0].count),
        totalHackathons: parseInt(hackathonsCount.rows[0].count),
        totalTeams: parseInt(teamsCount.rows[0].count),
        totalProjects: parseInt(projectsCount.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Get system stats error:', error);
    res.status(500).json({
      message: 'Internal server error fetching system statistics'
    });
  }
};
