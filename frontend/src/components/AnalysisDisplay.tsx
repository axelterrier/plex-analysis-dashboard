import React from 'react';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import ReactMarkdown from 'react-markdown';

interface AnalysisDisplayProps {
  media: any;
}

const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ media }) => {

  const getTitle = () => {
    if (media.type === 'episode') return media.show_title;
    return media.title;
  };

  const getSubtitle = () => {
    if (media.type === 'episode') return media.title;
    if (media.type === 'track') return `${media.artist} - ${media.album}`;
    return media.year;
  };

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 80px)', gap: 2, p: 2, overflow: 'hidden' }}>

      {/* Left Column */}
      <Box sx={{ 
        flex: '0 0 40%', 
        display: 'flex', 
        flexDirection: 'column', 
        gap: 2, 
        minHeight: 0, 
        overflow: 'hidden' 
      }}>
        
        {/* Card 1+2 Fusionnées: Poster + Title & Summary */}
        <Card sx={{ 
          flex: media.type === 'track' ? '0 0 auto' : 1, 
          display: 'flex', 
          flexDirection: 'column', 
          minHeight: 0, 
          overflow: 'hidden' 
        }}>
          <Box sx={{ 
            display: 'flex', 
            gap: 2, 
            p: 2, 
            pb: 3,
            height: '100%', 
            minHeight: 0, 
            alignItems: 'flex-start',
            overflow: 'hidden'
          }}>
            {media.thumb_url && (
              <Box sx={{ 
                flex: `0 0 ${media.type === 'track' ? '240px' : '180px'}`,
                display: 'flex', 
                alignItems: 'flex-start', 
                justifyContent: 'flex-start',
                minHeight: 0,
                minWidth: 0
              }}>
                <img 
                  src={media.thumb_url} 
                  alt={media.title} 
                  style={{ 
                    objectFit: 'contain', 
                    maxHeight: '100%', 
                    maxWidth: '100%',
                    borderRadius: media.type === 'track' ? '12px' : '8px',
                    display: 'block'
                  }}
                />
              </Box>
            )}
            <Box sx={{ 
              flex: 1, 
              overflowY: 'auto', 
              minHeight: 0,
              minWidth: 0,
              pr: 1
            }}>
              <Typography variant="h5" component="h2" sx={{ mb: 0.5, fontWeight: 600 }}>
                {getTitle()}
              </Typography>
              <Typography variant="body1" color="text.secondary" gutterBottom sx={{ mb: 1 }}>
                {getSubtitle()}
              </Typography>
              {media.summary &&
                <Typography variant="body2" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>
                  {media.summary}
                </Typography>
              }
            </Box>
          </Box>
        </Card>

        {/* Card 4: Cast & Crew */}
        {media.type !== 'track' && (
          <Card sx={{ 
            flex: 1.1, 
            display: 'flex', 
            flexDirection: 'column', 
            minHeight: 0, 
            overflow: 'hidden' 
          }}>
            <CardContent sx={{ 
              overflowY: 'auto', 
              minHeight: 0, 
              display: 'flex', 
              flexDirection: 'column',
              p: 2
            }}>
              <Typography variant="h6" component="h3" gutterBottom sx={{ mb: 1 }}>
                Cast & Crew
              </Typography>
              
              {/* Director */}
              {media.director && (
                <Box sx={{ mb: 2, pb: 2, borderBottom: '1px solid #444' }}>
                  <Chip label={`Director: ${media.director}`} variant="outlined" size="small" />
                </Box>
              )}
              
              {/* Actors Carousel */}
              <Box sx={{ 
                display: 'flex',
                gap: 2,
                overflowX: 'auto',
                overflowY: 'hidden',
                pb: 1,
                minHeight: 0,
                minWidth: 0,
                flex: 1,
                '&::-webkit-scrollbar': {
                  height: '6px'
                },
                '&::-webkit-scrollbar-track': {
                  background: '#333'
                },
                '&::-webkit-scrollbar-thumb': {
                  background: '#666',
                  borderRadius: '3px'
                }
              }}>
                {media.actors?.map((actor: any) => (
                  <Box key={`${actor.name}-${actor.role}`} sx={{ 
                    flex: '0 0 90px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    minWidth: 0
                  }}>
                    {actor.thumb && (
                      <Box sx={{ 
                        width: '80px', 
                        height: '80px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        backgroundColor: '#333',
                        mb: 1,
                        flexShrink: 0
                      }}>
                        <img 
                          src={actor.thumb} 
                          alt={actor.name}
                          style={{ 
                            width: '100%', 
                            height: '100%', 
                            objectFit: 'cover',
                            display: 'block'
                          }}
                        />
                      </Box>
                    )}
                    <Typography variant="caption" sx={{ 
                      fontWeight: 500, 
                      textAlign: 'center', 
                      fontSize: '0.8rem', 
                      wordBreak: 'break-word', 
                      lineHeight: 1.2,
                      minWidth: 0
                    }}>
                      {actor.name}
                    </Typography>
                    {actor.role && (
                      <Typography variant="caption" color="text.secondary" sx={{ 
                        textAlign: 'center', 
                        fontSize: '0.75rem', 
                        wordBreak: 'break-word', 
                        lineHeight: 1.2,
                        minWidth: 0
                      }}>
                        {actor.role}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Card 5: Genres / Lyrics */}
        <Card sx={{ 
          flex: media.type === 'track' ? 1.5 : 0.7, 
          display: 'flex', 
          flexDirection: 'column', 
          minHeight: 0, 
          overflow: 'hidden' 
        }}>
          <CardContent sx={{ 
            overflowY: 'auto', 
            minHeight: 0,
            p: 2,
            display: 'flex',
            flexDirection: 'column'
          }}>
            {media.type === 'track' ? (
              <>
                <Typography variant="h6" component="h3" gutterBottom sx={{ mb: 1 }}>
                  Lyrics
                </Typography>
                <Typography component="pre" sx={{ 
                  whiteSpace: 'pre-wrap', 
                  fontSize: '0.8rem',
                  overflow: 'auto',
                  minHeight: 0,
                  flex: 1,
                  lineHeight: 1.5,
                  wordBreak: 'break-word'
                }}>
                  {media.genius_lyrics || 'Lyrics not available.'}
                </Typography>
              </>
            ) : (
              <>
                <Typography variant="h6" component="h3" gutterBottom sx={{ mb: 1 }}>
                  Genres
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {media.genres?.map((genre: string) => (
                    <Chip label={genre} key={genre} size="small"/>
                  ))}
                </Box>
              </>
            )}
          </CardContent>
        </Card>

      </Box>

      {/* Right Column: AI Analysis */}
      <Box sx={{ 
        flex: '1 1 60%', 
        minHeight: 0, 
        overflow: 'hidden' 
      }}>
        <Card sx={{ 
          height: '100%', 
          display: 'flex', 
          flexDirection: 'column', 
          minHeight: 0, 
          overflow: 'hidden' 
        }}>
          <CardContent sx={{ 
            overflowY: 'auto', 
            minHeight: 0, 
            p: 3,
            display: 'flex',
            flexDirection: 'column'
          }}>
            <Typography variant="h4" component="h2" sx={{ 
              fontStyle: 'italic',
              mb: 2,
              flexShrink: 0
            }}>
              L'anecdote du jour
            </Typography>
            <Box sx={{ 
              flex: 1, 
              minHeight: 0,
              overflow: 'auto',
              '& p': { mb: 1.5, lineHeight: 1.6 },
              '& strong': { fontWeight: 600 },
              '& em': { fontStyle: 'italic' }
            }}>
              <ReactMarkdown>
                {media.ai_analysis || 'Génération de l\'anecdote en cours...'}
              </ReactMarkdown>
            </Box>
          </CardContent>
        </Card>
      </Box>

    </Box>
  );
};

export default AnalysisDisplay;