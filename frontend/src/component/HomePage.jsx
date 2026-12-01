import { useMemo, useState } from "react";
import "./App.css";

const drinks = [
  {
    name: "Cà phê sữa",
    category: "Cà phê",
    description: "Đậm vị cà phê, ngọt dịu sữa nhà làm.",
    price: "29.000đ",
    tag: "Bán chạy",
    art: "milk",
    icon: "☕",
  },
  {
    name: "Bạc xỉu",
    category: "Cà phê",
    description: "Nhiều sữa thơm béo, chút cà phê nhẹ nhàng.",
    price: "32.000đ",
    tag: "Được yêu thích",
    art: "bacxiu",
    icon: "🥛",
  },
  {
    name: "Latte cà phê",
    category: "Cà phê",
    description: "Espresso cân bằng cùng lớp sữa mịn.",
    price: "39.000đ",
    tag: "Mới",
    art: "latte",
    icon: "☕",
  },
  {
    name: "Cà phê dừa",
    category: "Cà phê",
    description: "Cốt dừa béo mượt, cà phê thơm nồng.",
    price: "42.000đ",
    tag: "Món nhà",
    art: "coconut",
    icon: "🥥",
  },
];

const categories = ["Tất cả", "Cà phê", "Trà trái cây"];

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path
          d="M9 14h19v12a7 7 0 0 1-7 7h-5a7 7 0 0 1-7-7V14Z"
          fill="currentColor"
        />
        <path
          d="M28 17h3a4 4 0 0 1 0 8h-4M14 9c0-2 2-2 2-4m6 4c0-2 2-2 2-4"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function HomePage() {
  const [activeCategory, setActiveCategory] = useState("Tất cả");
  const [cartCount, setCartCount] = useState(0);
  const visibleDrinks = useMemo(
    () =>
      activeCategory === "Tất cả" || activeCategory === "Cà phê" ? drinks : [],
    [activeCategory],
  );

  return (
    <div className="site-shell">
      <div className="announcement">
        <span>☀</span> Một chút dịu dàng, giao đến tận tay{" "}
        <a href="#menu">
          Khám phá menu <span>↗</span>
        </a>
      </div>
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Mộc Coffee - Trang chủ">
          <BrandMark />
          <span>
            MỘC<span className="brand-dot">.</span>
            <small>COFFEE & TEA</small>
          </span>
        </a>
        <nav className="main-nav" aria-label="Điều hướng chính">
          <a className="active" href="#home">
            Trang chủ
          </a>
          <a href="#menu">Thực đơn</a>
          <a href="#story">Câu chuyện Mộc</a>
          <a href="#visit">Cửa hàng</a>
        </nav>
        <div className="header-actions">
          <button className="icon-button search-button" aria-label="Tìm kiếm">
            ⌕
          </button>
          <button
            className="cart-button"
            onClick={() =>
              document
                .getElementById("menu")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <span className="bag-icon">▱</span>
            <span>Giỏ hàng</span>
            <b>{cartCount}</b>
          </button>
          <button className="mobile-menu" aria-label="Mở menu">
            ☰
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" /> CÀ PHÊ TỬ TẾ, MỖI NGÀY
            </div>
            <h1>
              Chậm một chút,
              <br />
              thơm <em>một ngày.</em>
            </h1>
            <p>
              Ghé Mộc, chọn một món mình thích. Tụi mình pha bằng hạt cà phê
              ngon và thật nhiều sự chăm chút.
            </p>
            <div className="hero-buttons">
              <a className="button button-dark" href="#menu">
                Đặt món ngay <span>↗</span>
              </a>
              <a className="text-link" href="#story">
                Chuyện của Mộc <span>→</span>
              </a>
            </div>
            <div className="hero-note">
              <span className="avatar-stack">
                <i>☕</i>
                <i>♡</i>
                <i>✿</i>
              </span>
              <span>
                <strong>4.9/5</strong>
                <small>được yêu thích bởi khách nhà Mộc</small>
              </span>
            </div>
          </div>
          <div className="hero-art" aria-label="Minh họa ly cà phê Mộc">
            <div className="art-sun" />
            <div className="art-sticker">
              Pha bằng
              <br />
              cả sự <em>thương</em>
              <span>✳</span>
            </div>
            <div className="plant plant-left">
              <i />
              <i />
              <i />
              <i />
              <b />
            </div>
            <div className="hero-cup">
              <div className="cup-steam">⌁</div>
              <div className="cup-top">
                <span />
              </div>
              <div className="cup-body">
                <strong>MỘC</strong>
                <small>COFFEE</small>
                <i>✳</i>
              </div>
              <div className="cup-shadow" />
            </div>
            <div className="coffee-bean bean-one" />
            <div className="coffee-bean bean-two" />
            <div className="art-caption">
              <span>01 / 04</span>
              <i /> Hạt tuyển chọn mỗi ngày
            </div>
          </div>
        </section>

        <section className="benefits" aria-label="Điểm đặc biệt của Mộc">
          <div>
            <span className="benefit-icon">✳</span>
            <p>
              <strong>Hạt cà phê tuyển chọn</strong>
              <small>Rang mới mỗi tuần</small>
            </p>
          </div>
          <div>
            <span className="benefit-icon">⌁</span>
            <p>
              <strong>Pha tươi khi bạn gọi</strong>
              <small>Giữ trọn hương vị</small>
            </p>
          </div>
          <div>
            <span className="benefit-icon">♡</span>
            <p>
              <strong>Giao nhanh, gói xinh</strong>
              <small>Vui vẻ đến tận tay</small>
            </p>
          </div>
          <div className="benefit-rating">
            <span>★★★★★</span>
            <p>
              <strong>4.9/5</strong>
              <small>từ 2.000+ khách hàng</small>
            </p>
          </div>
        </section>

        <section className="menu-section" id="menu">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> UỐNG GÌ HÔM NAY?
              </div>
              <h2>
                Món ngon <em>nhà Mộc</em>
              </h2>
              <p>Mỗi chiếc ly là một khoảng nghỉ thật dễ chịu.</p>
            </div>
            <a className="view-all" href="#menu">
              Xem toàn bộ thực đơn <span>→</span>
            </a>
          </div>
          <div className="menu-tabs" role="tablist" aria-label="Lọc danh mục">
            {categories.map((category) => (
              <button
                key={category}
                className={activeCategory === category ? "selected" : ""}
                onClick={() => setActiveCategory(category)}
                role="tab"
                aria-selected={activeCategory === category}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="product-grid">
            {visibleDrinks.length ? (
              visibleDrinks.map((drink, index) => (
                <article className="product-card" key={drink.name}>
                  <div className={`product-art ${drink.art}`}>
                    <span className="product-tag">{drink.tag}</span>
                    <div className="drink-illustration">
                      <div className="drink-straw" />
                      <div className="drink-cup">
                        <i>{drink.icon}</i>
                        <b>MỘC</b>
                      </div>
                      <span className="drink-saucer" />
                    </div>
                    <span className="product-number">0{index + 1}</span>
                  </div>
                  <div className="product-info">
                    <span className="product-category">{drink.category}</span>
                    <div className="product-title-row">
                      <h3>{drink.name}</h3>
                      <strong>{drink.price}</strong>
                    </div>
                    <p>{drink.description}</p>
                    <button
                      className="add-button"
                      onClick={() => setCartCount((count) => count + 1)}
                      aria-label={`Thêm ${drink.name} vào giỏ hàng`}
                    >
                      + <span>Thêm món</span>
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty-category">
                <span>☕</span>
                <strong>Danh mục này sắp có mặt</strong>
                <p>Mộc đang chuẩn bị thêm món ngon cho bạn.</p>
              </div>
            )}
          </div>
        </section>

        <section className="story-strip" id="story">
          <div className="story-art">
            <div className="story-circle">
              <span>✳</span>
              <b>
                ROASTED
                <br />
                WITH CARE
              </b>
            </div>
            <div className="story-beans">
              ●　●
              <br />
              　●　●
            </div>
          </div>
          <div className="story-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" /> CHUYỆN NHÀ MỘC
            </div>
            <h2>
              Tốt từ hạt,
              <br />
              <em>thật từ tâm.</em>
            </h2>
            <p>
              Tụi mình tin một ly cà phê ngon bắt đầu từ những điều giản dị: hạt
              tốt, cách pha tử tế và một người sẵn lòng lắng nghe bạn.
            </p>
            <a className="text-link" href="#visit">
              Tìm hiểu về Mộc <span>→</span>
            </a>
          </div>
        </section>
      </main>

      <footer id="visit">
        <a className="brand footer-brand" href="#home">
          <BrandMark />
          <span>
            MỘC<span className="brand-dot">.</span>
            <small>COFFEE & TEA</small>
          </span>
        </a>
        <p>Một góc nhỏ để ngày thêm vui.</p>
        <a href="tel:19001234">1900 1234</a>
        <span className="copyright">© 2025 Mộc Coffee</span>
      </footer>
    </div>
  );
}

export default HomePage;
