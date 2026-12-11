import { Box, CardMedia, Typography } from '@mui/material';

// Shows a collection image, or a named gradient placeholder when no image is set.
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
        background: 'linear-gradient(135deg, #6b4df6 0%, #14b8a6 100%)',
        p: 3,
        ...sx,
      }}
    >
      <Typography
        component="span"
        variant="h6"
        sx={{
          color: '#fff',
          fontWeight: 700,
          textAlign: 'center',
          overflowWrap: 'anywhere',
          textShadow: '0 1px 3px rgb(0 0 0 / 25%)',
        }}
      >
        {alt}
      </Typography>
    </Box>
  );
}
