import { Box, CardMedia } from '@mui/material';
import { ImageIcon } from 'lucide-react';

// Shows a collection's image_url, or a generic image icon when it is null.
export default function CollectionImage({ imageUrl, alt, sx }) {
  if (imageUrl) {
    return <CardMedia component="img" image={imageUrl} alt={alt} sx={{ objectFit: 'cover', ...sx }} />;
  }

  return (
    <Box
      role="img"
      aria-label={`${alt} (no image)`}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        bgcolor: '#f1f5f9',
        color: '#94a3b8',
        ...sx,
      }}
    >
      <ImageIcon size={40} strokeWidth={1.5} />
    </Box>
  );
}
