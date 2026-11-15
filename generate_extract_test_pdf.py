from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors

def generate_pdf():
    print("Generating extract_test_book.pdf...")
    c = canvas.Canvas("extract_test_book.pdf", pagesize=A4)
    width, height = A4

    for i in range(1, 11):
        if i % 2 != 0:
            c.setFillColor(colors.aliceblue)
        else:
            c.setFillColor(colors.whitesmoke)
            
        c.rect(0, 0, width, height, fill=True, stroke=False)
        
        # Add a nice border
        c.setStrokeColor(colors.black)
        c.setLineWidth(4)
        c.rect(20, 20, width - 40, height - 40)
        
        c.setFillColor(colors.black)
        c.setFont("Helvetica-Bold", 72)
        c.drawCentredString(width / 2, height / 2 + 50, f"PAGE {i}")
        
        c.setFont("Helvetica", 24)
        c.setFillColor(colors.dodgerblue if i % 2 != 0 else colors.crimson)
        if i % 2 != 0:
            c.drawCentredString(width / 2, height / 2 - 20, "ODD PAGE")
        else:
            c.drawCentredString(width / 2, height / 2 - 20, "EVEN PAGE")
            
        c.showPage()

    c.save()
    print("Done! extract_test_book.pdf generated successfully.")

if __name__ == "__main__":
    generate_pdf()
