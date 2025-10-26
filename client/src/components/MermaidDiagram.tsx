import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, ZoomIn, ZoomOut } from "lucide-react";

interface MermaidDiagramProps {
  diagram: string;
  fileName?: string;
}

export function MermaidDiagram({ diagram, fileName = "diagram" }: MermaidDiagramProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const handleExportPNG = async () => {
    if (!containerRef.current) {
      console.error('Container ref not available');
      setError('Export failed: diagram not ready');
      setTimeout(() => setError(null), 3000);
      return;
    }
    
    try {
      // Find the SVG element rendered by Mermaid
      const svgElement = containerRef.current.querySelector('svg');
      if (!svgElement) {
        console.error('No SVG element found in container');
        throw new Error('No diagram found to export');
      }

      console.log('Starting PNG export...');

      // Get SVG bounding box (accounts for position and size)
      const bbox = svgElement.getBBox();
      const width = bbox.width || 800;
      const height = bbox.height || 600;
      const x = bbox.x || 0;
      const y = bbox.y || 0;

      // Clone the SVG to avoid modifying the original
      const clonedSvg = svgElement.cloneNode(true) as SVGElement;
      
      // Set viewBox to account for bbox offset and dimensions
      clonedSvg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
      clonedSvg.setAttribute('width', width.toString());
      clonedSvg.setAttribute('height', height.toString());
      clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

      // Inline computed styles from the LIVE SVG (not the clone)
      const liveElements = svgElement.querySelectorAll('*');
      const clonedElements = clonedSvg.querySelectorAll('*');
      
      liveElements.forEach((liveElement, index) => {
        if (clonedElements[index]) {
          const computedStyle = window.getComputedStyle(liveElement);
          // Only copy essential visual properties to reduce bloat
          const importantProps = [
            'fill', 'stroke', 'stroke-width', 'font-family', 'font-size', 
            'font-weight', 'text-anchor', 'dominant-baseline', 'opacity',
            'fill-opacity', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap',
            'stroke-linejoin', 'marker-start', 'marker-end'
          ];
          
          const styleString = importantProps
            .map(prop => {
              const value = computedStyle.getPropertyValue(prop);
              return value ? `${prop}:${value}` : '';
            })
            .filter(Boolean)
            .join(';');
          
          if (styleString) {
            clonedElements[index].setAttribute('style', styleString);
          }
        }
      });

      // Remove any external resources that could taint the canvas
      const externalImages = clonedSvg.querySelectorAll('image[href^="http"], image[xlink\\:href^="http"]');
      externalImages.forEach(img => img.remove());
      
      // Normalize fonts to safe system fonts to avoid external font loading
      const textElements = clonedSvg.querySelectorAll('text, tspan');
      textElements.forEach(text => {
        text.setAttribute('font-family', 'Arial, sans-serif');
      });

      // Convert SVG to base64 data URL (prevents CORS/tainting issues)
      const svgData = new XMLSerializer().serializeToString(clonedSvg);
      const base64Data = btoa(unescape(encodeURIComponent(svgData)));
      const dataUrl = `data:image/svg+xml;base64,${base64Data}`;

      // Create canvas
      const canvas = document.createElement('canvas');
      canvas.width = width * 2; // 2x for better quality
      canvas.height = height * 2;
      const ctx = canvas.getContext('2d', { willReadFrequently: false });
      if (!ctx) {
        console.error('Could not get canvas context');
        throw new Error('Could not get canvas context');
      }

      // Set white background
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const img = new Image();
      img.crossOrigin = 'anonymous'; // Prevent tainting
      
      img.onload = () => {
        try {
          console.log('Image loaded, drawing to canvas...');
          ctx.scale(2, 2);
          ctx.drawImage(img, 0, 0);

          // Convert canvas to PNG and download
          canvas.toBlob((blob) => {
            if (blob) {
              console.log('PNG blob created, triggering download...');
              const downloadUrl = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = downloadUrl;
              link.download = `${fileName}.png`;
              link.style.display = 'none';
              document.body.appendChild(link);
              link.click();
              
              // Cleanup after a short delay
              setTimeout(() => {
                if (document.body.contains(link)) {
                  document.body.removeChild(link);
                }
                URL.revokeObjectURL(downloadUrl);
                console.log('Export completed successfully');
              }, 100);
            } else {
              console.error('Failed to create PNG blob');
              throw new Error('Failed to create PNG file');
            }
          }, 'image/png');
        } catch (drawError) {
          console.error('Canvas drawing error:', drawError);
          setError('Failed to render diagram to PNG');
          setTimeout(() => setError(null), 3000);
        }
      };
      
      img.onerror = (e) => {
        console.error('Image load error:', e);
        setError('Failed to load diagram for export');
        setTimeout(() => setError(null), 3000);
      };
      
      img.src = dataUrl;
    } catch (err) {
      console.error('Export error:', err);
      setError('Failed to export diagram. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  useEffect(() => {
    const renderDiagram = async () => {
      if (!containerRef.current) return;

      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: true,
          theme: 'default',
          securityLevel: 'loose',
        });

        containerRef.current.innerHTML = diagram;
        await mermaid.run({
          nodes: [containerRef.current],
        });
        setError(null);
      } catch (err) {
        console.error('Mermaid rendering error:', err);
        const errorMessage = err instanceof Error ? err.message : 'Failed to render diagram';
        setError(`Diagram syntax error: ${errorMessage.substring(0, 100)}`);
      }
    };

    renderDiagram();
  }, [diagram]);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.5));

  return (
    <div className="space-y-4" data-testid="mermaid-diagram">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleZoomOut}
            data-testid="button-zoom-out"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground">{Math.round(zoom * 100)}%</span>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleZoomIn}
            data-testid="button-zoom-in"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleExportPNG}
          data-testid="button-export-diagram"
        >
          <Download className="w-4 h-4 mr-2" />
          Export PNG
        </Button>
      </div>
      <Card className="p-8 overflow-auto min-h-96">
        {error ? (
          <div className="text-center text-destructive" data-testid="text-diagram-error">
            {error}
          </div>
        ) : (
          <div
            ref={containerRef}
            className="mermaid"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
          />
        )}
      </Card>
    </div>
  );
}
