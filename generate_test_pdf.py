import os
try:
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
    from PIL import Image, ImageDraw
except ImportError:
    print("Please run 'pip install reportlab pillow' first.")
    exit(1)

def create_markdown_test_pdf():
    c = canvas.Canvas("markdown_test.pdf", pagesize=letter)
    
    # Title
    c.setFont("Helvetica-Bold", 24)
    c.drawString(50, 750, "Markdown Extraction Test Document")
    
    # Paragraph
    c.setFont("Helvetica", 12)
    c.drawString(50, 710, "This document contains various elements to test the advanced data mining and markdown")
    c.drawString(50, 690, "extraction capabilities of the PdfToMarkdown tool.")
    
    # List
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, 640, "Feature List")
    c.setFont("Helvetica", 12)
    c.drawString(70, 610, "• AI OCR Fallback Engine")
    c.drawString(70, 590, "- Smart Data Extraction")
    c.drawString(70, 570, "1. Live WYSIWYG Split Pane")
    c.drawString(70, 550, "2. Code Block Detection")
    
    # Table
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, 500, "Performance Metrics")
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, 470, "Metric")
    c.drawString(200, 470, "Previous")
    c.drawString(350, 470, "Current")
    
    c.setFont("Helvetica", 12)
    c.drawString(50, 450, "Speed (ms)")
    c.drawString(200, 450, "450")
    c.drawString(350, 450, "120")
    
    c.drawString(50, 430, "Accuracy (%)")
    c.drawString(200, 430, "85")
    c.drawString(350, 430, "99.9")
    
    # Code block
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, 380, "Implementation Example")
    c.setFont("Courier", 11)
    c.drawString(50, 350, "function extractData(pdfBytes) {")
    c.drawString(70, 335, "  const result = await engine.mine(pdfBytes);")
    c.drawString(70, 320, "  return result.toMarkdown();")
    c.drawString(50, 305, "}")
    
    c.save()
    print("Created markdown_test.pdf")

def create_scanned_test_pdf():
    img = Image.new('RGB', (600, 200), color = (240, 240, 240))
    d = ImageDraw.Draw(img)
    d.text((20, 20), "SCANNED DOCUMENT DETECTED", fill=(255, 0, 0))
    d.text((20, 60), "This PDF contains exactly zero text nodes.", fill=(0, 0, 0))
    d.text((20, 100), "If you are reading this in the Markdown output, it means the", fill=(0, 0, 0))
    d.text((20, 140), "Tesseract.js AI OCR engine has successfully analyzed the canvas!", fill=(0, 0, 0))
    img.save("temp_scanned_image.jpg")
    
    c = canvas.Canvas("scanned_test.pdf", pagesize=letter)
    c.drawImage("temp_scanned_image.jpg", 50, 500, width=500, height=166)
    c.save()
    os.remove("temp_scanned_image.jpg")
    print("Created scanned_test.pdf")

if __name__ == "__main__":
    create_markdown_test_pdf()
    create_scanned_test_pdf()
