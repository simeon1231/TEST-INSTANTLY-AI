import { useState, useEffect } from 'react';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Typography,
  Button,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Paper,
  Divider,
  Chip,
  Modal,
  Alert,
  Avatar,
  InputBase,
  Badge
} from '@mui/material';
import {
  Add as AddIcon,
  AutoAwesome as AIIcon,
  Close as CloseIcon,
  Search as SearchIcon,
  Mic as MicIcon,
  FiberManualRecord as UnreadIcon
} from '@mui/icons-material';
import { styled, alpha } from '@mui/material/styles';

const API_BASE = 'http://localhost:3001';

// Styled components for Apple Mail look
const Search = styled('div')(({ theme }) => ({
  position: 'relative',
  borderRadius: 20,
  backgroundColor: alpha(theme.palette.common.white, 0.15),
  '&:hover': {
    backgroundColor: alpha(theme.palette.common.white, 0.25),
  },
  marginRight: theme.spacing(2),
  marginLeft: 0,
  width: '100%',
  [theme.breakpoints.up('sm')]: {
    marginLeft: theme.spacing(3),
    width: 'auto',
  },
  border: '1px solid #e0e0e0',
  backgroundColor: '#f8f9fa',
}));

const SearchIconWrapper = styled('div')(({ theme }) => ({
  padding: theme.spacing(0, 2),
  height: '100%',
  position: 'absolute',
  pointerEvents: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#666',
}));

const StyledInputBase = styled(InputBase)(({ theme }) => ({
  color: 'inherit',
  '& .MuiInputBase-input': {
    padding: theme.spacing(1, 1, 1, 0),
    paddingLeft: `calc(1em + ${theme.spacing(4)})`,
    paddingRight: `calc(1em + ${theme.spacing(4)})`,
    transition: theme.transitions.create('width'),
    width: '100%',
    fontSize: '14px',
  },
}));

const EmailListItem = styled(ListItem)(({ theme, selected }) => ({
  padding: '12px 16px',
  borderBottom: '1px solid #f0f0f0',
  backgroundColor: selected ? '#e3f2fd' : 'transparent',
  '&:hover': {
    backgroundColor: selected ? '#e3f2fd' : '#f5f5f5',
  },
  cursor: 'pointer',
}));

const EmailContent = styled(Box)(({ theme }) => ({
  padding: '24px',
  backgroundColor: '#ffffff',
  height: '100%',
  overflow: 'auto',
}));

export default function Home() {
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [emailForm, setEmailForm] = useState({
    to: '',
    cc: '',
    bcc: '',
    subject: '',
    body: ''
  });

  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/emails`);
      const data = await response.json();
      setEmails(data.emails || []);
    } catch (error) {
      setError('Failed to fetch emails');
    }
  };

  const handleEmailSelect = async (emailId) => {
    try {
      const response = await fetch(`${API_BASE}/api/emails/${emailId}`);
      const data = await response.json();
      setSelectedEmail(data.email);
    } catch (error) {
      setError('Failed to fetch email details');
    }
  };

  const handleComposeSubmit = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/emails`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailForm),
      });
      
      if (response.ok) {
        setComposeOpen(false);
        setEmailForm({ to: '', cc: '', bcc: '', subject: '', body: '' });
        fetchEmails();
      }
    } catch (error) {
      setError('Failed to save email');
    }
  };

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    
    setIsGenerating(true);
    try {
      const response = await fetch(`${API_BASE}/api/ai/generate-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      
      const data = await response.json();
      if (response.ok) {
        setEmailForm(prev => ({
          ...prev,
          subject: data.email.subject || '',
          body: data.email.body || ''
        }));
        setAiModalOpen(false);
        setAiPrompt('');
      } else {
        setError(data.error || 'Failed to generate email');
      }
    } catch (error) {
      setError('Failed to generate email');
    } finally {
      setIsGenerating(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const filteredEmails = emails.filter(email => 
    email.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    email.to?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Box sx={{ display: 'flex', height: '100vh', backgroundColor: '#f8f9fa' }}>
      {/* Sidebar - Apple Mail Style */}
      <Drawer
        variant="permanent"
        sx={{
          width: 320,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: 320,
            boxSizing: 'border-box',
            backgroundColor: '#ffffff',
            borderRight: '1px solid #e0e0e0',
          },
        }}
      >
        {/* Inbox Header */}
        <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0', backgroundColor: '#ffffff' }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: '#1a1a1a' }}>
            Inbox
          </Typography>
          
          {/* Search Bar */}
          <Search>
            <SearchIconWrapper>
              <SearchIcon />
            </SearchIconWrapper>
            <StyledInputBase
              placeholder="Search mail"
              inputProps={{ 'aria-label': 'search' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <IconButton sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}>
              <MicIcon sx={{ fontSize: 20, color: '#666' }} />
            </IconButton>
          </Search>
        </Box>

        {/* Email List */}
        <List sx={{ flex: 1, overflow: 'auto', padding: 0 }}>
          {filteredEmails.map((email) => (
            <EmailListItem
              key={email.id}
              selected={selectedEmail?.id === email.id}
              onClick={() => handleEmailSelect(email.id)}
              sx={{ padding: '12px 16px' }}
            >
              <Box sx={{ display: 'flex', alignItems: 'flex-start', width: '100%' }}>
                {/* Unread indicator */}
                <Box sx={{ mr: 1, mt: 0.5 }}>
                  <UnreadIcon sx={{ fontSize: 8, color: '#007AFF' }} />
                </Box>
                
                {/* Email content */}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontWeight: 500, 
                        color: '#1a1a1a',
                        fontSize: '14px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {email.to || 'Unknown Sender'}
                    </Typography>
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        color: '#666',
                        fontSize: '12px',
                        ml: 1,
                        flexShrink: 0
                      }}
                    >
                      {formatDate(email.created_at)}
                    </Typography>
                  </Box>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      color: '#333',
                      fontSize: '13px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      mb: 0.5
                    }}
                  >
                    {email.subject || 'No Subject'}
                  </Typography>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      color: '#666',
                      fontSize: '12px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      lineHeight: 1.3
                    }}
                  >
                    {email.body || 'No content'}
                  </Typography>
                </Box>
              </Box>
            </EmailListItem>
          ))}
        </List>
      </Drawer>

      {/* Main Content - Email View */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff' }}>
        {selectedEmail ? (
          <EmailContent>
            {/* Email Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Avatar 
                sx={{ 
                  width: 48, 
                  height: 48, 
                  bgcolor: '#007AFF',
                  mr: 2,
                  fontSize: '18px',
                  fontWeight: 600
                }}
              >
                {getInitials(selectedEmail.to || 'Unknown')}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#1a1a1a', mb: 0.5 }}>
                  {selectedEmail.to || 'Unknown Sender'}
                </Typography>
                <Typography variant="body2" sx={{ color: '#666', fontSize: '14px' }}>
                  To: {selectedEmail.to || 'Unknown'} &gt;
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ color: '#666', fontSize: '14px' }}>
                {formatDate(selectedEmail.created_at)}
              </Typography>
            </Box>

            {/* Email Subject */}
            <Typography variant="h5" sx={{ fontWeight: 600, color: '#1a1a1a', mb: 3 }}>
              {selectedEmail.subject || 'No Subject'}
            </Typography>

            {/* Email Body */}
            <Typography 
              variant="body1" 
              sx={{ 
                color: '#333',
                fontSize: '15px',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap'
              }}
            >
              {selectedEmail.body || 'No content'}
            </Typography>

            {/* CC/BCC info */}
            {(selectedEmail.cc || selectedEmail.bcc) && (
              <Box sx={{ mt: 3, pt: 2, borderTop: '1px solid #e0e0e0' }}>
                {selectedEmail.cc && (
                  <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                    <strong>CC:</strong> {selectedEmail.cc}
                  </Typography>
                )}
                {selectedEmail.bcc && (
                  <Typography variant="body2" sx={{ color: '#666' }}>
                    <strong>BCC:</strong> {selectedEmail.bcc}
                  </Typography>
                )}
              </Box>
            )}
          </EmailContent>
        ) : (
          <Box sx={{ 
            flex: 1, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: '#666',
            backgroundColor: '#ffffff'
          }}>
            <Typography variant="h6" sx={{ color: '#999' }}>
              Select an email from the sidebar to view
            </Typography>
          </Box>
        )}
      </Box>

      {/* Compose FAB */}
      <Fab
        color="primary"
        aria-label="compose"
        sx={{ 
          position: 'fixed', 
          bottom: 24, 
          right: 24,
          backgroundColor: '#007AFF',
          '&:hover': {
            backgroundColor: '#0056CC'
          }
        }}
        onClick={() => setComposeOpen(true)}
      >
        <AddIcon />
      </Fab>

      {/* Compose Dialog */}
      <Dialog
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Compose Email
          <IconButton
            aria-label="close"
            onClick={() => setComposeOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
            <TextField
              label="To"
              fullWidth
              value={emailForm.to}
              onChange={(e) => setEmailForm(prev => ({ ...prev, to: e.target.value }))}
            />
            <IconButton
              onClick={() => setAiModalOpen(true)}
              color="primary"
              title="AI Email Generation"
              sx={{ color: '#007AFF' }}
            >
              <AIIcon />
            </IconButton>
          </Box>
          <TextField
            label="CC"
            fullWidth
            value={emailForm.cc}
            onChange={(e) => setEmailForm(prev => ({ ...prev, cc: e.target.value }))}
            sx={{ mb: 2 }}
          />
          <TextField
            label="BCC"
            fullWidth
            value={emailForm.bcc}
            onChange={(e) => setEmailForm(prev => ({ ...prev, bcc: e.target.value }))}
            sx={{ mb: 2 }}
          />
          <TextField
            label="Subject"
            fullWidth
            value={emailForm.subject}
            onChange={(e) => setEmailForm(prev => ({ ...prev, subject: e.target.value }))}
            sx={{ mb: 2 }}
          />
          <TextField
            label="Body"
            fullWidth
            multiline
            rows={8}
            value={emailForm.body}
            onChange={(e) => setEmailForm(prev => ({ ...prev, body: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setComposeOpen(false)}>Cancel</Button>
          <Button onClick={handleComposeSubmit} variant="contained" sx={{ backgroundColor: '#007AFF' }}>
            Save Email
          </Button>
        </DialogActions>
      </Dialog>

      {/* AI Modal */}
      <Modal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        aria-labelledby="ai-modal-title"
      >
        <Box sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 400,
          bgcolor: 'background.paper',
          borderRadius: 2,
          boxShadow: 24,
          p: 4,
        }}>
          <Typography id="ai-modal-title" variant="h6" component="h2" gutterBottom>
            AI Email Generation ✨
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Describe what the email should be about (e.g., "Meeting request for Tuesday")
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            placeholder="Describe your email..."
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            sx={{ mb: 2 }}
          />
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
            <Button onClick={() => setAiModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAIGenerate}
              variant="contained"
              disabled={isGenerating || !aiPrompt.trim()}
              sx={{ backgroundColor: '#007AFF' }}
            >
              {isGenerating ? 'Generating...' : 'Generate'}
            </Button>
          </Box>
        </Box>
      </Modal>

      {/* Error Alert */}
      {error && (
        <Alert
          severity="error"
          onClose={() => setError('')}
          sx={{ position: 'fixed', top: 16, right: 16, zIndex: 9999 }}
        >
          {error}
        </Alert>
      )}
    </Box>
  );
}
