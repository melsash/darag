# QR Code Generation Guide

## Overview

The DaraGame Quiz Platform now includes local QR code generation, eliminating the dependency on external services like figma.site. QR codes are generated locally using the `qrcode` library and can be used for students to join games.

## Features

- ✅ **Local Generation**: No external dependencies
- ✅ **Customizable**: Different sizes and styles
- ✅ **Download Support**: Save QR codes as PNG images
- ✅ **Copy URL**: Copy game URLs to clipboard
- ✅ **Real-time Updates**: QR codes update when game PIN changes
- ✅ **Responsive Design**: Works on mobile and desktop

## Components

### QRCodeGenerator

The main component for generating QR codes:

```tsx
import { QRCodeGenerator } from './components/QRCodeGenerator';

<QRCodeGenerator
  gamePin="123456"
  gameUrl="http://localhost:3000/join?pin=123456"
  size={200}
  showControls={true}
  className="w-full"
/>
```

**Props:**
- `gamePin`: The game PIN (required)
- `gameUrl`: Custom URL (optional, defaults to current origin + join path)
- `size`: QR code size in pixels (default: 200)
- `showControls`: Show download/regenerate buttons (default: true)
- `className`: Additional CSS classes

### QRCodeDisplay

Updated component that uses QRCodeGenerator internally:

```tsx
import { QRCodeDisplay } from './components/QRCodeDisplay';

<QRCodeDisplay
  value="http://localhost:3000/join?pin=123456"
  gamePin="123456"
  size={200}
  showControls={false}
/>
```

## Usage Examples

### 1. Basic QR Code

```tsx
<QRCodeGenerator
  gamePin="123456"
  size={200}
/>
```

### 2. QR Code with Custom URL

```tsx
<QRCodeGenerator
  gamePin="123456"
  gameUrl="https://myapp.com/join?pin=123456"
  size={300}
  showControls={true}
/>
```

### 3. Mobile-Responsive QR Code

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  <QRCodeGenerator
    gamePin="123456"
    size={160}
    className="mx-auto sm:hidden"
    showControls={false}
  />
  <QRCodeGenerator
    gamePin="123456"
    size={200}
    className="mx-auto hidden sm:block"
    showControls={true}
  />
</div>
```

### 4. Using the Hook

```tsx
import { useQRCode } from './components/QRCodeGenerator';

const MyComponent = () => {
  const { generateQRCodeDataURL, generateQRCodeCanvas } = useQRCode();

  const handleGenerate = async () => {
    try {
      const dataUrl = await generateQRCodeDataURL('https://example.com');
      // Use dataUrl for image src or download
    } catch (error) {
      console.error('Failed to generate QR code:', error);
    }
  };

  return <button onClick={handleGenerate}>Generate QR Code</button>;
};
```

## Integration in Game Lobby

The QR code is automatically integrated into the GameLobby component:

```tsx
// In GameLobby.tsx
{showQR && (
  <div className="mt-4">
    <QRCodeDisplay 
      value={`${window.location.origin}/join?pin=${gamePin}`}
      gamePin={gamePin}
      size={160}
      className="mx-auto sm:hidden"
      showControls={false}
    />
    <QRCodeDisplay 
      value={`${window.location.origin}/join?pin=${gamePin}`}
      gamePin={gamePin}
      size={200}
      className="mx-auto hidden sm:block"
      showControls={true}
    />
  </div>
)}
```

## Testing

### QR Code Test Page

Access the test page by clicking the "QR Test" button on the home page or navigate to the QR test screen programmatically:

```tsx
setCurrentScreen('qr-test');
```

The test page includes:
- Interactive PIN generation
- Custom URL input
- Multiple QR code sizes
- Download and copy functionality
- Real-time URL preview

### Manual Testing

1. **Generate QR Code**: Enter a PIN and generate QR code
2. **Test URL**: Copy the generated URL and test in another browser
3. **Download**: Test the download functionality
4. **Regenerate**: Test the regenerate button
5. **Responsive**: Test on different screen sizes

## URL Structure

The generated URLs follow this pattern:

```
{origin}/join?pin={gamePin}
```

Examples:
- `http://localhost:3000/join?pin=123456`
- `https://myapp.com/join?pin=789012`
- `https://daragame.example.com/join?pin=555555`

## Styling

QR codes are styled with:
- White background
- Black foreground
- Rounded corners
- Border styling
- Responsive sizing

Custom styling can be applied via the `className` prop or by modifying the component CSS.

## Error Handling

The component includes error handling for:
- Invalid game PIN
- QR code generation failures
- Download errors
- Clipboard API failures

Error messages are displayed using toast notifications.

## Browser Support

- ✅ Chrome/Chromium
- ✅ Firefox
- ✅ Safari
- ✅ Edge
- ✅ Mobile browsers

## Performance

- QR codes are generated asynchronously
- Canvas-based rendering for better performance
- Lazy loading of QR code library
- Efficient re-rendering only when props change

## Security

- No external API calls
- All generation happens client-side
- URLs are validated before generation
- No sensitive data in QR codes

## Troubleshooting

### Common Issues

1. **QR Code not generating**
   - Check if gamePin is provided
   - Verify browser supports Canvas API
   - Check console for errors

2. **Download not working**
   - Ensure browser allows downloads
   - Check if QR code was generated successfully
   - Verify file permissions

3. **URL not copying**
   - Check if clipboard API is available
   - Ensure HTTPS context for clipboard access
   - Check browser permissions

### Debug Mode

Enable debug logging:

```tsx
// Add to your component
console.log('QR Code props:', { gamePin, gameUrl, size });
```

## Future Enhancements

- [ ] Custom QR code colors
- [ ] Logo overlay support
- [ ] Batch QR code generation
- [ ] QR code scanning integration
- [ ] Analytics tracking
- [ ] Custom error correction levels

## Dependencies

- `qrcode`: ^1.5.3 - QR code generation
- `@types/qrcode`: ^1.5.5 - TypeScript types

## Migration from External Service

If migrating from figma.site or other external QR services:

1. Replace external QR components with `QRCodeGenerator`
2. Update URLs to use local origin
3. Test QR code functionality
4. Update any hardcoded external URLs
5. Remove external QR dependencies

The new system provides better performance, reliability, and user experience while eliminating external dependencies.